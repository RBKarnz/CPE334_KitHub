// TEST-123, TEST-127, TEST-128 (AC-123, AC-127, AC-128): expiry on read, checkout of an expired
// request, and cancel or reject after the window end (contract F-10 3.1 to 3.5, 3.7; D-22, D-23;
// F10-D3, F10-D4, F10-D7). Approvals go through the real API at a fixed clock (8.1).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestApp, prisma } from "../helpers/app.js";
import { signIn } from "../helpers/auth.js";
import { createCheckoutWorld, postCheckout, snapshotCheckoutState } from "../helpers/checkout.js";
import { resetDb } from "../helpers/db.js";
import { approveAt, expiryEntries, signInAt, unitsFor } from "../helpers/expiry.js";
import { createRequest, createUnit } from "../helpers/factories.js";
import { fixClock } from "../helpers/overdue.js";
import { getAs, postCancel, postDecision, snapshotRequestState } from "../helpers/requests.js";

const app = createTestApp();

beforeEach(async () => {
  await resetDb(prisma);
});
afterEach(() => vi.useRealTimers());

const expiredMessage = (id: number) => `Request #${id} has expired: it was not checked out within 48 hours of approval.`;

describe("TEST-123 (AC-123): an APPROVED request expires on read at its window end, once", () => {
  it("TEST-123 (a) to (c): APPROVED 1 ms before the end, EXPIRED at it for both roles, one System entry", async () => {
    const w = await createCheckoutWorld(prisma);
    await createUnit(prisma, { itemTypeId: w.arduino.id });
    const r = await createRequest(prisma, { borrowerId: w.b1.id, itemTypeId: w.arduino.id, quantity: 1, loanDays: 3 });
    const APPROVED_AT = "2026-12-04T08:00:00.000Z"; // Fri 4 Dec 2026, 15:00 ICT
    const END = "2026-12-08T08:00:00.000Z"; // Tue 8 Dec 2026, 15:00 ICT
    fixClock(APPROVED_AT);
    await approveAt(app, APPROVED_AT, r.id);

    // (a) 1 ms before the window end.
    const b1 = await signInAt(app, "2026-12-08T07:59:59.999Z", "borrower1");
    const c1 = await signIn(app, "custodian1");
    const ownDetail = await getAs(app, b1, `/api/requests/${r.id}`);
    expect(ownDetail.status).toBe(200);
    expect(ownDetail.body.status).toBe("APPROVED");
    expect(ownDetail.body.pickupBy).toBe(END);
    const ownList = await getAs(app, b1, "/api/requests");
    expect(ownList.body.items.find((i: { id: number }) => i.id === r.id)).toMatchObject({ status: "APPROVED", pickupBy: END });
    const custodianDetail = await getAs(app, c1, `/api/requests/${r.id}`);
    expect(custodianDetail.body).toMatchObject({ status: "APPROVED", pickupBy: END });
    expect(await expiryEntries(prisma, r.id)).toHaveLength(0);

    // (b) at the window end: the Borrower's list first, then the detail, then the Custodian detail.
    vi.setSystemTime(new Date(END));
    const listAtEnd = await getAs(app, b1, "/api/requests");
    expect(listAtEnd.status).toBe(200);
    expect(listAtEnd.body.items.find((i: { id: number }) => i.id === r.id)).toMatchObject({ status: "EXPIRED", pickupBy: END });
    expect((await getAs(app, b1, `/api/requests/${r.id}`)).body).toMatchObject({ status: "EXPIRED", pickupBy: END });
    const custodianAtEnd = await getAs(app, c1, `/api/requests/${r.id}`);
    expect(custodianAtEnd.body).toMatchObject({ status: "EXPIRED", pickupBy: END });
    expect(custodianAtEnd.body.history.at(-1)).toMatchObject({
      occurredAt: END,
      actor: null,
      entityType: "REQUEST",
      action: "STATUS_CHANGED",
      fromStatus: "APPROVED",
      toStatus: "EXPIRED",
      details: null,
    });

    // (c) exactly one entry, with the System actor and the window end as its time; updatedAt = the read time.
    const entries = await expiryEntries(prisma, r.id);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      entityType: "REQUEST",
      action: "STATUS_CHANGED",
      fromStatus: "APPROVED",
      toStatus: "EXPIRED",
      actorType: "SYSTEM",
      actorUserId: null,
      requestId: r.id,
      details: null,
    });
    expect(entries[0].occurredAt.toISOString()).toBe(END);
    const stored = await prisma.borrowRequest.findUniqueOrThrow({ where: { id: r.id } });
    expect(stored.status).toBe("EXPIRED");
    expect(stored.updatedAt.toISOString()).toBe(END);

    // A later read writes no second entry.
    vi.setSystemTime(new Date("2026-12-08T09:00:00.000Z"));
    expect((await getAs(app, c1, "/api/requests")).status).toBe(200);
    expect(await expiryEntries(prisma, r.id)).toHaveLength(1);
  });

  it("TEST-123: pickupBy is null for a PENDING request", async () => {
    const w = await createCheckoutWorld(prisma);
    const r = await createRequest(prisma, { borrowerId: w.b1.id, itemTypeId: w.arduino.id, quantity: 1, loanDays: 3 });
    fixClock("2026-12-04T08:00:00.000Z");
    const res = await getAs(app, await signIn(app, "borrower1"), `/api/requests/${r.id}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("pickupBy", null);
  });
});

describe("TEST-127 (AC-127): checkout of a request whose window has ended", () => {
  it("TEST-127 (a) to (c): 1 ms before the end succeeds; at the end 409 REQUEST_EXPIRED, nothing changes", async () => {
    const w = await createCheckoutWorld(prisma);
    const units = [];
    for (let i = 0; i < 4; i++) units.push(await createUnit(prisma, { itemTypeId: w.arduino.id }));
    const r = await createRequest(prisma, { borrowerId: w.b1.id, itemTypeId: w.arduino.id, quantity: 2, loanDays: 3 });
    const rPrime = await createRequest(prisma, { borrowerId: w.b2.id, itemTypeId: w.arduino.id, quantity: 2, loanDays: 3 });
    const APPROVED_AT = "2026-12-03T03:00:00.000Z"; // Thu 3 Dec 2026, 10:00 ICT
    const END = "2026-12-07T03:00:00.000Z"; // Mon 7 Dec 2026, 10:00 ICT
    fixClock(APPROVED_AT);
    await approveAt(app, APPROVED_AT, r.id);
    await approveAt(app, APPROVED_AT, rPrime.id);

    // (a) 1 ms before the end, R' is checked out with two units.
    const c1 = await signInAt(app, "2026-12-07T02:59:59.999Z", "custodian1");
    const ok = await postCheckout(app, c1, rPrime.id, unitsFor(rPrime.lines[0].id, [units[0].id, units[1].id]));
    expect(ok.status).toBe(201);
    expect(ok.body.status).toBe("CHECKED_OUT");

    // (b) at the end, R is refused and nothing changes.
    vi.setSystemTime(new Date(END));
    const before = await snapshotCheckoutState(prisma);
    const res = await postCheckout(app, c1, r.id, unitsFor(r.lines[0].id, [units[2].id, units[3].id]));
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("REQUEST_EXPIRED");
    expect(res.body.error.message).toBe(expiredMessage(r.id));
    expect(res.body.error.details).toBeUndefined();
    expect(await snapshotCheckoutState(prisma)).toEqual(before);
    const left = await prisma.unit.findMany({ where: { id: { in: [units[2].id, units[3].id] } }, select: { status: true } });
    expect(left.map((u) => u.status)).toEqual(["AVAILABLE", "AVAILABLE"]);

    // (c) the next read expires R with one System entry at the window end.
    const read = await getAs(app, c1, `/api/requests/${r.id}`);
    expect(read.body.status).toBe("EXPIRED");
    const entries = await expiryEntries(prisma, r.id);
    expect(entries).toHaveLength(1);
    expect(entries[0].actorType).toBe("SYSTEM");
    expect(entries[0].occurredAt.toISOString()).toBe(END);
  });
});

describe("TEST-128 (AC-128): cancel and reject after the window end", () => {
  it("TEST-128 (a) to (c): cancel and reject give 409 INVALID_STATE naming EXPIRED; approving another request works", async () => {
    const w = await createCheckoutWorld(prisma);
    await createUnit(prisma, { itemTypeId: w.arduino.id });
    await createUnit(prisma, { itemTypeId: w.esp32.id });
    const r = await createRequest(prisma, { borrowerId: w.b1.id, itemTypeId: w.arduino.id, quantity: 1, loanDays: 3 });
    const q = await createRequest(prisma, { borrowerId: w.b2.id, itemTypeId: w.esp32.id, quantity: 1, loanDays: 3 });
    fixClock("2026-11-30T03:00:00.000Z"); // Mon 30 Nov 2026, 10:00 ICT
    await approveAt(app, "2026-11-30T03:00:00.000Z", r.id);

    // Wed 2 Dec 2026, 10:00 ICT: R's window end.
    const END = "2026-12-02T03:00:00.000Z";
    const b1 = await signInAt(app, END, "borrower1");
    const c1 = await signIn(app, "custodian1");

    const before = await snapshotRequestState(prisma);
    const cancel = await postCancel(app, b1, r.id);
    expect(cancel.status).toBe(409);
    expect(cancel.body.error.code).toBe("INVALID_STATE");
    expect(cancel.body.error.message).toBe(`Request #${r.id} cannot be cancelled because it is EXPIRED.`);
    expect(await snapshotRequestState(prisma)).toEqual(before);

    const reject = await postDecision(app, c1, r.id, "reject", { reason: "Not picked up." });
    expect(reject.status).toBe(409);
    expect(reject.body.error.code).toBe("INVALID_STATE");
    expect(reject.body.error.message).toBe(`Request #${r.id} cannot be rejected because it is EXPIRED, not PENDING.`);
    expect(await snapshotRequestState(prisma)).toEqual(before);

    // (c) the expiry of R runs first and does not block Q.
    const approve = await postDecision(app, c1, q.id, "approve", {});
    expect(approve.status).toBe(200);
    expect(approve.body.status).toBe("APPROVED");
    const stored = await prisma.borrowRequest.findUniqueOrThrow({ where: { id: r.id } });
    expect(stored.status).toBe("EXPIRED");
    expect(stored.decidedAt?.toISOString()).toBe("2026-11-30T03:00:00.000Z");
    expect(await expiryEntries(prisma, r.id)).toHaveLength(1);
  });
});
