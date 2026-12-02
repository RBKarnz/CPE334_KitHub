// TEST-124 to TEST-126 (AC-124 to AC-126): reserved units lower the available count, and create,
// edit and approve count reservations (contract F-10 3.1, 3.6, 3.7; BR-01, BR-04, BR-14; F10-D2,
// F10-D5). Approvals go through the real API at a fixed clock (8.1).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestApp, prisma } from "../helpers/app.js";
import { signIn } from "../helpers/auth.js";
import { createCheckoutWorld, postCheckout } from "../helpers/checkout.js";
import { resetDb } from "../helpers/db.js";
import { approveAt, availableCounts, signInAt, unitsFor } from "../helpers/expiry.js";
import { addLine, createBorrower, createItemType, createRequest, createUnit } from "../helpers/factories.js";
import { createLoanedRequest, fixClock } from "../helpers/overdue.js";
import { linesBody, patchRequest, postCancel, postDecision, postRequest, snapshotRequestState } from "../helpers/requests.js";

const app = createTestApp();

beforeEach(async () => {
  await resetDb(prisma);
});
afterEach(() => vi.useRealTimers());

const MON_10 = "2026-11-30T03:00:00.000Z"; // Mon 30 Nov 2026, 10:00 ICT

async function unitsOf(itemTypeId: number, count: number) {
  const units = [];
  for (let i = 0; i < count; i++) units.push(await createUnit(prisma, { itemTypeId }));
  return units;
}

describe("TEST-124 (AC-124): availableCount subtracts the quantities of APPROVED requests", () => {
  it("TEST-124 (a) to (e): PENDING reserves nothing; approve reserves; cancel, checkout and expiry release", async () => {
    const w = await createCheckoutWorld(prisma);
    const a = await createItemType(prisma, { name: "Sensor A", maxQuantityPerRequest: 5 });
    const units = await unitsOf(a.id, 3);
    const p1 = await createRequest(prisma, { borrowerId: w.b1.id, itemTypeId: a.id, quantity: 2, loanDays: 3 });
    const p2 = await createRequest(prisma, { borrowerId: w.b2.id, itemTypeId: a.id, quantity: 1, loanDays: 3 });
    fixClock(MON_10);
    await approveAt(app, MON_10, p2.id);

    // (a) 3 − P2's 1; P1 is PENDING and reserves nothing.
    const reader = await signIn(app, "borrower1");
    expect(await availableCounts(app, reader, a.id)).toEqual([2, 2]);

    // (b) approve P1 at 10:05: 3 − 2 − 1.
    await approveAt(app, "2026-11-30T03:05:00.000Z", p1.id);
    expect(await availableCounts(app, reader, a.id)).toEqual([0, 0]);

    // (c) B2 cancels P2: its reservation ends.
    const b2 = await signIn(app, "borrower2");
    expect((await postCancel(app, b2, p2.id)).status).toBe(200);
    expect(await availableCounts(app, reader, a.id)).toEqual([1, 1]);

    // (d) P1 is checked out with 2 units: 1 AVAILABLE, nothing reserved.
    const c1 = await signIn(app, "custodian1");
    expect((await postCheckout(app, c1, p1.id, unitsFor(p1.lines[0].id, [units[0].id, units[1].id]))).status).toBe(201);
    expect(await availableCounts(app, reader, a.id)).toEqual([1, 1]);

    // (e) a new B2 request for 1 of A, approved at 10:10, reserves the last unit until its window end.
    const p3 = await createRequest(prisma, { borrowerId: w.b2.id, itemTypeId: a.id, quantity: 1, loanDays: 3 });
    await approveAt(app, "2026-11-30T03:10:00.000Z", p3.id);
    const beforeEnd = await signInAt(app, "2026-12-02T03:09:59.999Z", "borrower1");
    expect(await availableCounts(app, beforeEnd, a.id)).toEqual([0, 0]);
    vi.setSystemTime(new Date("2026-12-02T03:10:00.000Z")); // Wed 2 Dec 2026, 10:10 ICT
    expect(await availableCounts(app, beforeEnd, a.id)).toEqual([1, 1]);
  });

  it("TEST-124: the count is never below 0 when a reserved unit leaves AVAILABLE (F10-D2)", async () => {
    const w = await createCheckoutWorld(prisma);
    const a = await createItemType(prisma, { name: "Sensor A", maxQuantityPerRequest: 5 });
    const units = await unitsOf(a.id, 2);
    const r = await createRequest(prisma, { borrowerId: w.b1.id, itemTypeId: a.id, quantity: 2, loanDays: 3 });
    fixClock(MON_10);
    await approveAt(app, MON_10, r.id);
    await prisma.unit.update({ where: { id: units[0].id }, data: { status: "MAINTENANCE" } });
    expect(await availableCounts(app, await signIn(app, "borrower1"), a.id)).toEqual([0, 0]);
  });
});

describe("TEST-125 (AC-125): create and edit count reservations; an expired request no longer blocks", () => {
  it("TEST-125 (a) to (d): 409 while R2 reserves both units; after R2's window end, create works and BR-04, BR-14 ignore R2", async () => {
    const w = await createCheckoutWorld(prisma);
    await unitsOf(w.arduino.id, 2);
    await createUnit(prisma, { itemTypeId: w.esp32.id });
    const loaned = await createItemType(prisma, { name: "Loaned item", maxQuantityPerRequest: 5 });
    const LATER = "2026-12-10T10:00:00.000Z"; // Thu 10 Dec: nobody is overdue
    await createLoanedRequest(prisma, { borrowerId: w.b1.id, custodianId: w.c1.id, dueAt: LATER, lines: [{ itemTypeId: loaned.id, count: 3 }] });
    await createLoanedRequest(prisma, { borrowerId: w.b2.id, custodianId: w.c1.id, dueAt: LATER, lines: [{ itemTypeId: loaned.id, count: 3 }] });
    const r2 = await createRequest(prisma, { borrowerId: w.b2.id, itemTypeId: w.arduino.id, quantity: 2, loanDays: 3 });
    const p = await createRequest(prisma, { borrowerId: w.b1.id, itemTypeId: w.esp32.id, quantity: 1, loanDays: 3 });
    fixClock(MON_10);
    await approveAt(app, MON_10, r2.id);

    // (a) Tue 1 Dec 10:00 ICT: both Arduino units are reserved by R2.
    const b1 = await signInAt(app, "2026-12-01T03:00:00.000Z", "borrower1");
    const before = await snapshotRequestState(prisma);
    const create = await postRequest(app, b1, linesBody(3, [w.arduino.id, 1]));
    expect(create.status).toBe(409);
    expect(create.body.error.code).toBe("ITEM_TYPE_UNAVAILABLE");
    expect(create.body.error.message).toBe("Arduino Uno R3 has no available units.");
    expect(await snapshotRequestState(prisma)).toEqual(before);

    // (b) editing P to 1 Arduino is refused the same way; P is unchanged.
    const edit = await patchRequest(app, b1, p.id, linesBody(3, [w.arduino.id, 1]));
    expect(edit.status).toBe(409);
    expect(edit.body.error.code).toBe("ITEM_TYPE_UNAVAILABLE");
    expect(await snapshotRequestState(prisma)).toEqual(before);

    // (c) Wed 2 Dec 10:00 ICT, R2's window end: the same create succeeds and R2 is EXPIRED.
    const b1Later = await signInAt(app, "2026-12-02T03:00:00.000Z", "borrower1");
    expect((await postRequest(app, b1Later, linesBody(3, [w.arduino.id, 1]))).status).toBe(201);
    expect((await prisma.borrowRequest.findUniqueOrThrow({ where: { id: r2.id } })).status).toBe("EXPIRED");

    // (d) B2 asks for 2 Arduino: R2 is not open (BR-04) and not held (BR-14): 3 + 2 = 5.
    const b2 = await signIn(app, "borrower2");
    const again = await postRequest(app, b2, linesBody(3, [w.arduino.id, 2]));
    expect(again.status).toBe(201);
  });
});

describe("TEST-126 (AC-126): approval counts the other APPROVED requests' reservations", () => {
  it("TEST-126 (a), (b): 409 ITEM_TYPE_UNAVAILABLE naming the short line, request stays PENDING; a request that fits is approved", async () => {
    const w = await createCheckoutWorld(prisma);
    const b3 = await createBorrower(prisma, { username: "borrower3", displayName: "Borrower Three" });
    await unitsOf(w.arduino.id, 3);
    await unitsOf(w.esp32.id, 1);
    const r1 = await createRequest(prisma, { borrowerId: w.b1.id, itemTypeId: w.arduino.id, quantity: 2, loanDays: 3 });
    const r2 = await createRequest(prisma, { borrowerId: w.b2.id, itemTypeId: w.arduino.id, quantity: 2, loanDays: 3 });
    await addLine(prisma, r2.id, w.esp32.id, 1);
    const r3 = await createRequest(prisma, { borrowerId: b3.id, itemTypeId: w.arduino.id, quantity: 1, loanDays: 3 });
    const NOW = "2026-12-01T03:00:00.000Z"; // Tue 1 Dec 2026, 10:00 ICT
    fixClock(NOW);
    await approveAt(app, NOW, r1.id);
    const c1 = await signIn(app, "custodian1");

    // (a) 3 − R1's 2 = 1 Arduino left; R2 asks for 2.
    const before = await snapshotRequestState(prisma);
    const res = await postDecision(app, c1, r2.id, "approve", {});
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("ITEM_TYPE_UNAVAILABLE");
    expect(res.body.error.message).toBe("Arduino Uno R3 has only 1 available unit; you asked for 2.");
    expect(res.body.error.details).toEqual([{ field: "lines[0].itemTypeId", issue: "1 available" }]);
    expect(await snapshotRequestState(prisma)).toEqual(before);
    expect((await prisma.borrowRequest.findUniqueOrThrow({ where: { id: r2.id } })).status).toBe("PENDING");

    // (b) R3 asks for the last one.
    const ok = await postDecision(app, c1, r3.id, "approve", {});
    expect(ok.status).toBe(200);
    expect(await availableCounts(app, c1, w.arduino.id)).toEqual([0, 0]);
  });
});
