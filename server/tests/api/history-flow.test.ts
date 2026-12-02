// TEST-155 (AC-155): one full flow through the real endpoints, then both history views hold
// exactly the entries the features wrote (contract F-13 8.2). Each step has its own minute
// (F-13 8.1); entries of one step share occurredAt and are compared as a set.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTestApp, prisma } from "../helpers/app.js";
import { signIn } from "../helpers/auth.js";
import { postUnit, repairUnit } from "../helpers/catalog.js";
import { postCheckout } from "../helpers/checkout.js";
import { resetDb } from "../helpers/db.js";
import { createBorrower, createCustodian, createItemType } from "../helpers/factories.js";
import { getAs, patchRequest, postDecision, postRequest } from "../helpers/requests.js";
import { postReturnLoan } from "../helpers/returns.js";

const app = createTestApp();

beforeEach(async () => {
  await resetDb(prisma);
});
afterEach(() => vi.useRealTimers());

/** Tuesday 1 Dec 2026, 09:00 ICT plus `minutes` (a business day, so the due dates are plain). */
const minute = (minutes: number) => new Date(Date.UTC(2026, 11, 1, 2, minutes));
const step = (n: number) => vi.setSystemTime(minute(n));

type Item = {
  occurredAt: string;
  entityType: string;
  action: string;
  fromStatus: string | null;
  toStatus: string | null;
  loan: { returnCondition: string | null } | null;
};
/** One entry as "<minute> <entity> <action> <from>→<to>", with the loan's condition on a return. */
const describeEntry = (x: Item) =>
  `${new Date(x.occurredAt).getUTCMinutes()} ${x.entityType} ${x.action} ${x.fromStatus ?? "-"}→${x.toStatus ?? "-"}` +
  (x.loan && x.toStatus === "RETURNED" ? ` ${x.loan.returnCondition}` : "");

/** The entries grouped by minute in the order given, each group sorted, for set comparison. */
const bySteps = (items: Item[]) => {
  const groups: string[][] = [];
  let last = "";
  for (const x of items) {
    if (x.occurredAt !== last) groups.push([]);
    groups[groups.length - 1].push(describeEntry(x));
    last = x.occurredAt;
  }
  return groups.map((g) => g.sort());
};

describe("TEST-155 (AC-155): history after one full flow", () => {
  it("TEST-155: unit history 6 entries and Borrower history 7 entries, newest first, as the features wrote them", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: minute(0) });
    const c1 = await createCustodian(prisma, { username: "custodian1", displayName: "Custodian One" });
    const b1 = await createBorrower(prisma, { username: "borrower1", displayName: "Borrower One" });
    const nano = await createItemType(prisma, { name: "Arduino Nano", maxLoanDays: 14, maxQuantityPerRequest: 2 });
    const custodian = await signIn(app, "custodian1");
    const borrower = await signIn(app, "borrower1");

    step(1); // (1) the Custodian adds the unit.
    const added = await postUnit(app, custodian, nano.id, { assetTag: "KH-NANO-0001" });
    expect(added.status).toBe(201);
    const unitId: number = added.body.id;

    step(2); // (2) B1 creates R: 1 of A for 3 days.
    const created = await postRequest(app, borrower, { lines: [{ itemTypeId: nano.id, quantity: 1 }], loanDays: 3 });
    expect(created.status).toBe(201);
    const requestId: number = created.body.id;

    step(3); // (3) B1 edits R to 5 days.
    expect((await patchRequest(app, borrower, requestId, { lines: [{ itemTypeId: nano.id, quantity: 1 }], loanDays: 5 })).status).toBe(200);

    step(4); // (4) the Custodian approves.
    expect((await postDecision(app, custodian, requestId, "approve", {})).status).toBe(200);

    step(5); // (5) and checks out with the unit.
    const lineId: number = created.body.lines[0].id;
    const out = await postCheckout(app, custodian, requestId, { units: [{ lineId, unitId }] });
    expect(out.status).toBe(201);
    const loanId: number = out.body.lines[0].loans[0].id;

    step(6); // (6) returns it damaged.
    expect((await postReturnLoan(app, custodian, loanId, { condition: "DAMAGED" })).status).toBe(200);

    step(7); // (7) repairs the unit.
    expect((await repairUnit(app, custodian, unitId)).status).toBe(200);

    step(8);
    const unit = await getAs(app, custodian, `/api/units/${unitId}/history`);
    expect(unit.status).toBe(200);
    expect(unit.body.entries).toHaveLength(6);
    expect(bySteps(unit.body.entries)).toEqual([
      ["7 UNIT STATUS_CHANGED MAINTENANCE→AVAILABLE"],
      ["6 LOAN STATUS_CHANGED ACTIVE→RETURNED DAMAGED", "6 UNIT STATUS_CHANGED ON_LOAN→MAINTENANCE"],
      ["5 LOAN CREATED -→ACTIVE", "5 UNIT STATUS_CHANGED AVAILABLE→ON_LOAN"],
      ["1 UNIT CREATED -→AVAILABLE"],
    ]);
    for (const x of unit.body.entries) expect(x).toMatchObject({ actorType: "USER", actorRole: "CUSTODIAN", actor: { id: c1.id } });
    expect(unit.body.loans).toHaveLength(1);
    expect(unit.body.loans[0]).toMatchObject({
      id: loanId,
      status: "RETURNED",
      request: { id: requestId },
      borrower: { id: b1.id, username: "borrower1", displayName: "Borrower One" },
      returnCondition: "DAMAGED",
    });

    const mine = await getAs(app, borrower, "/api/history");
    expect(mine.status).toBe(200);
    expect(mine.body.entries).toHaveLength(7);
    expect(bySteps(mine.body.entries)).toEqual([
      ["6 LOAN STATUS_CHANGED ACTIVE→RETURNED DAMAGED", "6 REQUEST STATUS_CHANGED CHECKED_OUT→RETURNED"],
      ["5 LOAN CREATED -→ACTIVE", "5 REQUEST STATUS_CHANGED APPROVED→CHECKED_OUT"],
      ["4 REQUEST STATUS_CHANGED PENDING→APPROVED"],
      ["3 REQUEST EDITED -→-"],
      ["2 REQUEST CREATED -→PENDING"],
    ]);
    // B1's own steps carry B1; the Custodian's are "A Custodian" (F13-D2).
    const own = mine.body.entries.filter((x: { actor: unknown }) => x.actor !== null);
    expect(own.map(describeEntry).sort()).toEqual(["2 REQUEST CREATED -→PENDING", "3 REQUEST EDITED -→-"]);
    for (const x of own) expect(x).toMatchObject({ actorRole: "BORROWER", actor: { id: b1.id } });
  });
});
