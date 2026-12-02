// TEST-150 to TEST-154 (AC-150 to AC-154): GET /api/units/:id/history and GET /api/history
// (contract F-13 3.3 to 3.7, 5.1, 5.2). These tests check selection, order and access only, so
// the loans and history entries are inserted directly (F-13 8.1); TEST-155 uses the real endpoints.
import { ActorType, HistoryEntity, LoanStatus, RequestStatus, UnitStatus, type Prisma } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestApp, prisma } from "../helpers/app.js";
import { signIn } from "../helpers/auth.js";
import { createCheckoutWorld } from "../helpers/checkout.js";
import { resetDb } from "../helpers/db.js";
import { createRequest, createUnit } from "../helpers/factories.js";
import { detailFields, getAs, snapshotRequestState } from "../helpers/requests.js";

const app = createTestApp();

beforeEach(async () => {
  await resetDb(prisma);
});

/** 1 Dec 2026, 09:00 ICT plus `minutes`: every step of the test data has its own minute. */
const at = (minutes: number) => new Date(Date.UTC(2026, 11, 1, 2, minutes));

type EntryInput = Omit<Prisma.HistoryEntryUncheckedCreateInput, "actorType" | "occurredAt"> & {
  minute: number;
  by: number | null;
};

/** Inserts one history entry; `by: null` is the System actor (SDS 4.6). */
const entry = ({ minute, by, ...data }: EntryInput) =>
  prisma.historyEntry.create({
    data: {
      ...data,
      occurredAt: at(minute),
      actorType: by === null ? ActorType.SYSTEM : ActorType.USER,
      actorUserId: by,
    },
  });

/** A finished loan of `unitId` on a new CHECKED_OUT→RETURNED request line, inserted as test data. */
async function finishedLoan(options: {
  borrowerId: number;
  itemTypeId: number;
  unitId: number;
  outBy: number;
  outMinute: number;
  backBy: number;
  backMinute: number;
  condition: "GOOD" | "DAMAGED";
}) {
  const r = await createRequest(prisma, {
    borrowerId: options.borrowerId,
    itemTypeId: options.itemTypeId,
    status: RequestStatus.RETURNED,
    loanDays: 3,
  });
  const loan = await prisma.loan.create({
    data: {
      requestLineId: r.lines[0].id,
      unitId: options.unitId,
      status: LoanStatus.RETURNED,
      checkedOutAt: at(options.outMinute),
      checkedOutById: options.outBy,
      dueAt: new Date(at(options.outMinute).getTime() + 3 * 86_400_000),
      returnedAt: at(options.backMinute),
      returnedById: options.backBy,
      returnCondition: options.condition,
    },
  });
  return { request: r, loan };
}

/** The data of TEST-150 and TEST-151 (contract 8.2). */
async function unitWorld() {
  const w = await createCheckoutWorld(prisma);
  const u = await createUnit(prisma, { itemTypeId: w.arduino.id, assetTag: "KH-ARD-0001", status: UnitStatus.AVAILABLE });
  const v = await createUnit(prisma, { itemTypeId: w.arduino.id, assetTag: "KH-ARD-0002", status: UnitStatus.AVAILABLE });

  const e = {
    uCreated: await entry({ minute: 0, by: w.c1.id, entityType: HistoryEntity.UNIT, unitId: u.id, action: "CREATED", toStatus: "AVAILABLE" }),
    vCreated: await entry({ minute: 0, by: w.c1.id, entityType: HistoryEntity.UNIT, unitId: v.id, action: "CREATED", toStatus: "AVAILABLE" }),
  };

  // R1 of B1: U out at minute 10 by C1, back good at minute 20 by C2.
  const r1 = await finishedLoan({ borrowerId: w.b1.id, itemTypeId: w.arduino.id, unitId: u.id, outBy: w.c1.id, outMinute: 10, backBy: w.c2.id, backMinute: 20, condition: "GOOD" });
  const r1Request = await entry({ minute: 10, by: w.c1.id, entityType: HistoryEntity.REQUEST, requestId: r1.request.id, action: "STATUS_CHANGED", fromStatus: "APPROVED", toStatus: "CHECKED_OUT" });
  const r1Out = await entry({ minute: 10, by: w.c1.id, entityType: HistoryEntity.UNIT, requestId: r1.request.id, unitId: u.id, action: "STATUS_CHANGED", fromStatus: "AVAILABLE", toStatus: "ON_LOAN" });
  const r1Lent = await entry({ minute: 10, by: w.c1.id, entityType: HistoryEntity.LOAN, requestId: r1.request.id, unitId: u.id, loanId: r1.loan.id, action: "CREATED", toStatus: "ACTIVE" });

  // V lent on R3 of B1 at minute 15: never in U's history.
  const r3 = await finishedLoan({ borrowerId: w.b1.id, itemTypeId: w.arduino.id, unitId: v.id, outBy: w.c1.id, outMinute: 15, backBy: w.c1.id, backMinute: 16, condition: "GOOD" });
  await entry({ minute: 15, by: w.c1.id, entityType: HistoryEntity.UNIT, requestId: r3.request.id, unitId: v.id, action: "STATUS_CHANGED", fromStatus: "AVAILABLE", toStatus: "ON_LOAN" });
  await entry({ minute: 15, by: w.c1.id, entityType: HistoryEntity.LOAN, requestId: r3.request.id, unitId: v.id, loanId: r3.loan.id, action: "CREATED", toStatus: "ACTIVE" });

  const r1Back = await entry({ minute: 20, by: w.c2.id, entityType: HistoryEntity.LOAN, requestId: r1.request.id, unitId: u.id, loanId: r1.loan.id, action: "STATUS_CHANGED", fromStatus: "ACTIVE", toStatus: "RETURNED", details: { condition: "GOOD" } });
  const r1Free = await entry({ minute: 20, by: w.c2.id, entityType: HistoryEntity.UNIT, requestId: r1.request.id, unitId: u.id, action: "STATUS_CHANGED", fromStatus: "ON_LOAN", toStatus: "AVAILABLE" });

  // R2 of B2: U out at minute 30 by C2, back damaged at minute 40 by C1, repaired at minute 50 by C2.
  const r2 = await finishedLoan({ borrowerId: w.b2.id, itemTypeId: w.arduino.id, unitId: u.id, outBy: w.c2.id, outMinute: 30, backBy: w.c1.id, backMinute: 40, condition: "DAMAGED" });
  const r2Out = await entry({ minute: 30, by: w.c2.id, entityType: HistoryEntity.UNIT, requestId: r2.request.id, unitId: u.id, action: "STATUS_CHANGED", fromStatus: "AVAILABLE", toStatus: "ON_LOAN" });
  const r2Lent = await entry({ minute: 30, by: w.c2.id, entityType: HistoryEntity.LOAN, requestId: r2.request.id, unitId: u.id, loanId: r2.loan.id, action: "CREATED", toStatus: "ACTIVE" });
  const r2Back = await entry({ minute: 40, by: w.c1.id, entityType: HistoryEntity.LOAN, requestId: r2.request.id, unitId: u.id, loanId: r2.loan.id, action: "STATUS_CHANGED", fromStatus: "ACTIVE", toStatus: "RETURNED", details: { condition: "DAMAGED" } });
  const r2Broken = await entry({ minute: 40, by: w.c1.id, entityType: HistoryEntity.UNIT, requestId: r2.request.id, unitId: u.id, action: "STATUS_CHANGED", fromStatus: "ON_LOAN", toStatus: "MAINTENANCE" });
  const repaired = await entry({ minute: 50, by: w.c2.id, entityType: HistoryEntity.UNIT, unitId: u.id, action: "STATUS_CHANGED", fromStatus: "MAINTENANCE", toStatus: "AVAILABLE" });

  return { ...w, u, v, r1, r2, r3, e: { ...e, r1Request, r1Out, r1Lent, r1Back, r1Free, r2Out, r2Lent, r2Back, r2Broken, repaired } };
}

const userOf = (u: { id: number; username: string; displayName: string }) => ({ id: u.id, username: u.username, displayName: u.displayName });

describe("TEST-150 (AC-150): a Custodian reads the history of a unit", () => {
  it("TEST-150: the unit, its loans newest first and exactly its UNIT and LOAN entries, newest first", async () => {
    const s = await unitWorld();
    const res = await getAs(app, await signIn(app, "custodian1"), `/api/units/${s.u.id}/history`);

    expect(res.status).toBe(200);
    expect(res.body.unit).toEqual({
      id: s.u.id,
      assetTag: "KH-ARD-0001",
      status: "AVAILABLE",
      itemType: { id: s.arduino.id, name: "Arduino Uno R3" },
    });

    // Loans: R2's (checked out at minute 30) before R1's (minute 10); nothing of V.
    expect(res.body.loans).toEqual([
      {
        id: s.r2.loan.id,
        status: "RETURNED",
        request: { id: s.r2.request.id },
        borrower: userOf(s.b2),
        checkedOutAt: at(30).toISOString(),
        checkedOutBy: userOf(s.c2),
        dueAt: s.r2.loan.dueAt.toISOString(),
        returnedAt: at(40).toISOString(),
        returnedBy: userOf(s.c1),
        returnCondition: "DAMAGED",
      },
      {
        id: s.r1.loan.id,
        status: "RETURNED",
        request: { id: s.r1.request.id },
        borrower: userOf(s.b1),
        checkedOutAt: at(10).toISOString(),
        checkedOutBy: userOf(s.c1),
        dueAt: s.r1.loan.dueAt.toISOString(),
        returnedAt: at(20).toISOString(),
        returnedBy: userOf(s.c2),
        returnCondition: "GOOD",
      },
    ]);

    // Entries: newest first (occurredAt desc, then id desc, F13-D1); no REQUEST entry, nothing of V.
    const e = s.e;
    expect(res.body.entries.map((x: { id: number }) => x.id)).toEqual([
      e.repaired.id,
      e.r2Broken.id,
      e.r2Back.id,
      e.r2Lent.id,
      e.r2Out.id,
      e.r1Free.id,
      e.r1Back.id,
      e.r1Lent.id,
      e.r1Out.id,
      e.uCreated.id,
    ]);

    const byId = new Map(res.body.entries.map((x: { id: number }) => [x.id, x]));
    expect(byId.get(e.repaired.id)).toEqual({
      id: e.repaired.id,
      occurredAt: at(50).toISOString(),
      actorType: "USER",
      actorRole: "CUSTODIAN",
      actor: userOf(s.c2),
      entityType: "UNIT",
      action: "STATUS_CHANGED",
      fromStatus: "MAINTENANCE",
      toStatus: "AVAILABLE",
      details: null,
      request: null,
      loan: null,
    });
    expect(byId.get(e.r2Back.id)).toEqual({
      id: e.r2Back.id,
      occurredAt: at(40).toISOString(),
      actorType: "USER",
      actorRole: "CUSTODIAN",
      actor: userOf(s.c1),
      entityType: "LOAN",
      action: "STATUS_CHANGED",
      fromStatus: "ACTIVE",
      toStatus: "RETURNED",
      details: { condition: "DAMAGED" },
      request: { id: s.r2.request.id },
      loan: {
        id: s.r2.loan.id,
        unit: { id: s.u.id, assetTag: "KH-ARD-0001" },
        itemType: { id: s.arduino.id, name: "Arduino Uno R3" },
        returnCondition: "DAMAGED",
      },
    });
    expect(byId.get(e.r1Out.id)).toMatchObject({ request: { id: s.r1.request.id }, loan: null, actor: userOf(s.c1) });
  });
});

describe("TEST-151 (AC-151): unit history access and input", () => {
  it("TEST-151: Borrower 403, no session 401, unknown unit 404, id abc 400, a query field 400; nothing written", async () => {
    const s = await unitWorld();
    const before = await snapshotRequestState(prisma);
    const custodian = await signIn(app, "custodian1");

    const a = await getAs(app, await signIn(app, "borrower1"), `/api/units/${s.u.id}/history`);
    expect(a.status).toBe(403);
    expect(a.body.error.code).toBe("FORBIDDEN");

    const b = await getAs(app, undefined, `/api/units/${s.u.id}/history`);
    expect(b.status).toBe(401);
    expect(b.body.error.code).toBe("UNAUTHENTICATED");

    const c = await getAs(app, custodian, "/api/units/999999/history");
    expect(c.status).toBe(404);
    expect(c.body.error).toMatchObject({ code: "NOT_FOUND", message: "Unit 999999 does not exist." });

    for (const id of ["abc", "0", "2147483648"]) {
      const d = await getAs(app, custodian, `/api/units/${id}/history`);
      expect(d.status, id).toBe(400);
      expect(d.body.error.code).toBe("VALIDATION_FAILED");
      expect(detailFields(d).some((f) => f === "id" || f.endsWith(".id")), id).toBe(true);
    }

    const e = await getAs(app, custodian, `/api/units/${s.u.id}/history?x=1`);
    expect(e.status).toBe(400);
    expect(e.body.error.code).toBe("VALIDATION_FAILED");
    expect(detailFields(e).some((f) => f === "x" || f.endsWith(".x"))).toBe(true);

    expect(await snapshotRequestState(prisma)).toEqual(before);
  });
});

/** The data of TEST-152 to TEST-154 (contract 8.2). */
async function borrowerWorld() {
  const w = await createCheckoutWorld(prisma);
  const unit = await createUnit(prisma, { itemTypeId: w.arduino.id, assetTag: "KH-ARD-0001" });

  // R1 of B1: created, approved, checked out, returned.
  const r1 = await finishedLoan({ borrowerId: w.b1.id, itemTypeId: w.arduino.id, unitId: unit.id, outBy: w.c1.id, outMinute: 20, backBy: w.c2.id, backMinute: 30, condition: "GOOD" });
  const r1Created = await entry({ minute: 0, by: w.b1.id, entityType: HistoryEntity.REQUEST, requestId: r1.request.id, action: "CREATED", toStatus: "PENDING" });
  const r1Approved = await entry({ minute: 10, by: w.c1.id, entityType: HistoryEntity.REQUEST, requestId: r1.request.id, action: "STATUS_CHANGED", fromStatus: "PENDING", toStatus: "APPROVED" });
  const r1Out = await entry({ minute: 20, by: w.c1.id, entityType: HistoryEntity.REQUEST, requestId: r1.request.id, action: "STATUS_CHANGED", fromStatus: "APPROVED", toStatus: "CHECKED_OUT" });
  // A UNIT entry with the request's ID (as checkout writes it): never in the Borrower's history.
  const r1Unit = await entry({ minute: 20, by: w.c1.id, entityType: HistoryEntity.UNIT, requestId: r1.request.id, unitId: unit.id, action: "STATUS_CHANGED", fromStatus: "AVAILABLE", toStatus: "ON_LOAN" });
  const r1Lent = await entry({ minute: 20, by: w.c1.id, entityType: HistoryEntity.LOAN, requestId: r1.request.id, unitId: unit.id, loanId: r1.loan.id, action: "CREATED", toStatus: "ACTIVE" });
  const r1Back = await entry({ minute: 30, by: w.c2.id, entityType: HistoryEntity.LOAN, requestId: r1.request.id, unitId: unit.id, loanId: r1.loan.id, action: "STATUS_CHANGED", fromStatus: "ACTIVE", toStatus: "RETURNED", details: { condition: "GOOD" } });
  const r1Done = await entry({ minute: 30, by: w.c2.id, entityType: HistoryEntity.REQUEST, requestId: r1.request.id, action: "STATUS_CHANGED", fromStatus: "CHECKED_OUT", toStatus: "RETURNED" });

  // R2 of B2: never in B1's history.
  const r2 = await createRequest(prisma, { borrowerId: w.b2.id, itemTypeId: w.esp32.id, loanDays: 3 });
  const r2Created = await entry({ minute: 5, by: w.b2.id, entityType: HistoryEntity.REQUEST, requestId: r2.id, action: "CREATED", toStatus: "PENDING" });

  // R3 of B1: created, cancelled by B1.
  const r3 = await createRequest(prisma, { borrowerId: w.b1.id, itemTypeId: w.esp32.id, status: RequestStatus.CANCELLED, loanDays: 3 });
  const r3Created = await entry({ minute: 40, by: w.b1.id, entityType: HistoryEntity.REQUEST, requestId: r3.id, action: "CREATED", toStatus: "PENDING" });
  const r3Cancelled = await entry({ minute: 41, by: w.b1.id, entityType: HistoryEntity.REQUEST, requestId: r3.id, action: "STATUS_CHANGED", fromStatus: "PENDING", toStatus: "CANCELLED" });

  // R3' of B1: approved, then expired by the System (F-10).
  const r3x = await createRequest(prisma, { borrowerId: w.b1.id, itemTypeId: w.multimeter.id, status: RequestStatus.EXPIRED, loanDays: 3 });
  const r3xCreated = await entry({ minute: 42, by: w.b1.id, entityType: HistoryEntity.REQUEST, requestId: r3x.id, action: "CREATED", toStatus: "PENDING" });
  const r3xApproved = await entry({ minute: 43, by: w.c2.id, entityType: HistoryEntity.REQUEST, requestId: r3x.id, action: "STATUS_CHANGED", fromStatus: "PENDING", toStatus: "APPROVED" });
  const r3xExpired = await entry({ minute: 50, by: null, entityType: HistoryEntity.REQUEST, requestId: r3x.id, action: "STATUS_CHANGED", fromStatus: "APPROVED", toStatus: "EXPIRED" });

  return {
    ...w,
    unit,
    r1,
    r2,
    r3,
    r3x,
    e: { r1Created, r1Approved, r1Out, r1Unit, r1Lent, r1Back, r1Done, r2Created, r3Created, r3Cancelled, r3xCreated, r3xApproved, r3xExpired },
  };
}

/** B1's entries of TEST-152, newest first (occurredAt desc, then id desc). */
const b1Order = (e: Awaited<ReturnType<typeof borrowerWorld>>["e"]) => [
  e.r3xExpired.id,
  e.r3xApproved.id,
  e.r3xCreated.id,
  e.r3Cancelled.id,
  e.r3Created.id,
  e.r1Done.id,
  e.r1Back.id,
  e.r1Lent.id,
  e.r1Out.id,
  e.r1Approved.id,
  e.r1Created.id,
];

type Item = { id: number; actorType: string; actorRole: string | null; actor: unknown };

describe("TEST-152 (AC-152): a Borrower reads their own history", () => {
  it("TEST-152: exactly their REQUEST and LOAN entries, newest first; Custodians hidden; the System entry", async () => {
    const s = await borrowerWorld();
    const res = await getAs(app, await signIn(app, "borrower1"), "/api/history");

    expect(res.status).toBe(200);
    expect(res.body.borrower).toEqual(userOf(s.b1));
    expect(res.body.entries.map((x: Item) => x.id)).toEqual(b1Order(s.e));

    const byId = new Map<number, Item>(res.body.entries.map((x: Item) => [x.id, x]));
    // B1's own actions carry B1.
    for (const own of [s.e.r1Created, s.e.r3Created, s.e.r3Cancelled, s.e.r3xCreated])
      expect(byId.get(own.id)).toMatchObject({ actorType: "USER", actorRole: "BORROWER", actor: userOf(s.b1) });
    // Custodian actions: no Custodian identity (F13-D2).
    for (const staff of [s.e.r1Approved, s.e.r1Out, s.e.r1Lent, s.e.r1Back, s.e.r1Done, s.e.r3xApproved])
      expect(byId.get(staff.id)).toMatchObject({ actorType: "USER", actorRole: "CUSTODIAN", actor: null });
    expect(byId.get(s.e.r3xExpired.id)).toMatchObject({ actorType: "SYSTEM", actorRole: null, actor: null, toStatus: "EXPIRED" });
    expect(byId.get(s.e.r1Back.id)).toMatchObject({
      entityType: "LOAN",
      request: { id: s.r1.request.id },
      loan: { id: s.r1.loan.id, unit: { id: s.unit.id, assetTag: "KH-ARD-0001" }, itemType: { id: s.arduino.id, name: "Arduino Uno R3" }, returnCondition: "GOOD" },
    });
    // No Custodian's name or username anywhere in the Borrower's response (F03-D7, F06-D4).
    const text = JSON.stringify(res.body);
    for (const c of [s.c1, s.c2]) {
      expect(text).not.toContain(c.username);
      expect(text).not.toContain(c.displayName);
    }
  });
});

describe("TEST-153 (AC-153): a Custodian reads a Borrower's history", () => {
  it("TEST-153: ?borrowerId=B1 gives B1's entries with every actor; missing 400; a Custodian or unknown id 404", async () => {
    const s = await borrowerWorld();
    const cookie = await signIn(app, "custodian1");

    const a = await getAs(app, cookie, `/api/history?borrowerId=${s.b1.id}`);
    expect(a.status).toBe(200);
    expect(a.body.borrower).toEqual(userOf(s.b1));
    expect(a.body.entries.map((x: Item) => x.id)).toEqual(b1Order(s.e));
    const byId = new Map<number, Item>(a.body.entries.map((x: Item) => [x.id, x]));
    expect(byId.get(s.e.r1Approved.id)).toMatchObject({ actorRole: "CUSTODIAN", actor: userOf(s.c1) });
    expect(byId.get(s.e.r1Back.id)).toMatchObject({ actorRole: "CUSTODIAN", actor: userOf(s.c2) });
    expect(byId.get(s.e.r1Created.id)).toMatchObject({ actorRole: "BORROWER", actor: userOf(s.b1) });
    expect(byId.get(s.e.r3xExpired.id)).toMatchObject({ actorType: "SYSTEM", actorRole: null, actor: null });

    const b = await getAs(app, cookie, "/api/history");
    expect(b.status).toBe(400);
    expect(b.body.error.code).toBe("VALIDATION_FAILED");
    expect(detailFields(b).some((f) => f === "borrowerId" || f.endsWith(".borrowerId"))).toBe(true);

    for (const id of [s.c1.id, 999999]) {
      const c = await getAs(app, cookie, `/api/history?borrowerId=${id}`);
      expect(c.status, String(id)).toBe(404);
      expect(c.body.error).toMatchObject({ code: "NOT_FOUND", message: `Borrower ${id} does not exist.` });
    }

    for (const query of ["borrowerId=abc", `borrowerId=${s.b1.id}&x=1`]) {
      const d = await getAs(app, cookie, `/api/history?${query}`);
      expect(d.status, query).toBe(400);
      expect(d.body.error.code).toBe("VALIDATION_FAILED");
    }
  });
});

describe("TEST-154 (AC-154): a Borrower cannot choose whose history", () => {
  it("TEST-154: borrowerId of another Borrower or their own is 400 with no entries; no session 401; nothing written", async () => {
    const s = await borrowerWorld();
    const before = await snapshotRequestState(prisma);
    const cookie = await signIn(app, "borrower1");

    for (const id of [s.b2.id, s.b1.id]) {
      const res = await getAs(app, cookie, `/api/history?borrowerId=${id}`);
      expect(res.status, String(id)).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_FAILED");
      expect(detailFields(res).some((f) => f === "borrowerId" || f.endsWith(".borrowerId"))).toBe(true);
      expect(res.body.entries).toBeUndefined();
    }

    const none = await getAs(app, undefined, "/api/history");
    expect(none.status).toBe(401);
    expect(none.body.error.code).toBe("UNAUTHENTICATED");

    expect(await snapshotRequestState(prisma)).toEqual(before);
  });
});

describe("TEST-152 (AC-152, F13-D5): expiry runs before the Borrower history is read", () => {
  afterEach(() => vi.useRealTimers());

  it("TEST-152 (F13-D5): an ended pickup window shows its System expiry entry first; the unit history does not expire", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-07T03:00:00.000Z") });
    const w = await createCheckoutWorld(prisma);
    const unit = await createUnit(prisma, { itemTypeId: w.arduino.id, assetTag: "KH-ARD-0001" });
    // Approved Monday 30 Nov 10:00 ICT: the window ended Wednesday 2 Dec 10:00 (F-10 3.4).
    const r = await createRequest(prisma, {
      borrowerId: w.b1.id,
      itemTypeId: w.arduino.id,
      status: RequestStatus.APPROVED,
      decidedById: w.c1.id,
      decidedAt: new Date("2026-11-30T03:00:00.000Z"),
      loanDays: 3,
    });
    const created = await entry({ minute: 0, by: w.b1.id, entityType: HistoryEntity.REQUEST, requestId: r.id, action: "CREATED", toStatus: "PENDING" });

    // The unit history reads no request state, so it leaves the request APPROVED (F13-D5).
    expect((await getAs(app, await signIn(app, "custodian1"), `/api/units/${unit.id}/history`)).status).toBe(200);
    expect((await prisma.borrowRequest.findUniqueOrThrow({ where: { id: r.id } })).status).toBe("APPROVED");

    const res = await getAs(app, await signIn(app, "borrower1"), "/api/history");
    expect(res.status).toBe(200);
    expect(res.body.entries).toHaveLength(2);
    expect(res.body.entries[0]).toMatchObject({
      actorType: "SYSTEM",
      actorRole: null,
      actor: null,
      entityType: "REQUEST",
      action: "STATUS_CHANGED",
      fromStatus: "APPROVED",
      toStatus: "EXPIRED",
      request: { id: r.id },
    });
    expect(res.body.entries[1].id).toBe(created.id);
    expect((await prisma.borrowRequest.findUniqueOrThrow({ where: { id: r.id } })).status).toBe("EXPIRED");
  });
});
