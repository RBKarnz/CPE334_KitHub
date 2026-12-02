// TEST-129 and TEST-130 (AC-129, AC-130): expiry writes one entry under concurrent reads, and two
// approvals cannot reserve the same units (contract F-10 3.5, 3.8; NFR-05, NFR-09; F10-D6).
import { afterEach, describe, expect, it, vi } from "vitest";
import { createTestApp, prisma } from "../helpers/app.js";
import { signIn } from "../helpers/auth.js";
import { createCheckoutWorld } from "../helpers/checkout.js";
import { resetDb } from "../helpers/db.js";
import { approveAt, availableCounts, expiryEntries, signInAt } from "../helpers/expiry.js";
import { createItemType, createRequest, createUnit } from "../helpers/factories.js";
import { fixClock } from "../helpers/overdue.js";
import { getAs, postDecision } from "../helpers/requests.js";

const app = createTestApp();
afterEach(() => vi.useRealTimers());

describe("TEST-129 (AC-129): two simultaneous reads expire a request once", () => {
  it("TEST-129: Borrower detail and Custodian list at the window end → both EXPIRED, one entry, 5 rounds", async () => {
    for (let round = 0; round < 5; round++) {
      vi.useRealTimers();
      await resetDb(prisma);
      const w = await createCheckoutWorld(prisma);
      await createUnit(prisma, { itemTypeId: w.arduino.id });
      const r = await createRequest(prisma, { borrowerId: w.b1.id, itemTypeId: w.arduino.id, quantity: 1, loanDays: 3 });
      fixClock("2026-11-30T03:00:00.000Z"); // Mon 30 Nov 2026, 10:00 ICT
      await approveAt(app, "2026-11-30T03:00:00.000Z", r.id);
      const b1 = await signInAt(app, "2026-12-02T03:00:00.000Z", "borrower1"); // the window end
      const c1 = await signIn(app, "custodian1");

      const [detail, list] = await Promise.all([getAs(app, b1, `/api/requests/${r.id}`), getAs(app, c1, "/api/requests")]);
      expect([detail.status, list.status], `round ${round}`).toEqual([200, 200]);
      expect(detail.body.status, `round ${round}`).toBe("EXPIRED");
      expect(list.body.items.find((i: { id: number }) => i.id === r.id)?.status, `round ${round}`).toBe("EXPIRED");
      expect(await expiryEntries(prisma, r.id), `round ${round}`).toHaveLength(1);
    }
  });
});

describe("TEST-130 (AC-130): two simultaneous approvals cannot over-reserve", () => {
  it("TEST-130: 3 units, two PENDING requests of 2 → one 200 and one 409 ITEM_TYPE_UNAVAILABLE, 5 rounds", async () => {
    for (let round = 0; round < 5; round++) {
      vi.useRealTimers();
      await resetDb(prisma);
      const w = await createCheckoutWorld(prisma);
      const a = await createItemType(prisma, { name: "Sensor A", maxQuantityPerRequest: 5 });
      for (let i = 0; i < 3; i++) await createUnit(prisma, { itemTypeId: a.id });
      const r1 = await createRequest(prisma, { borrowerId: w.b1.id, itemTypeId: a.id, quantity: 2, loanDays: 3 });
      const r2 = await createRequest(prisma, { borrowerId: w.b2.id, itemTypeId: a.id, quantity: 2, loanDays: 3 });
      fixClock("2026-12-01T03:00:00.000Z");
      const c1 = await signIn(app, "custodian1");
      const c2 = await signIn(app, "custodian2");

      const results = await Promise.all([
        postDecision(app, c1, r1.id, "approve", {}),
        postDecision(app, c2, r2.id, "approve", {}),
      ]);
      expect(results.map((r) => r.status).sort(), `round ${round}`).toEqual([200, 409]);
      expect(results.find((r) => r.status === 409)!.body.error.code, `round ${round}`).toBe("ITEM_TYPE_UNAVAILABLE");
      expect(await availableCounts(app, c1, a.id), `round ${round}`).toEqual([1, 1]);

      const reserved = await prisma.requestLine.aggregate({
        _sum: { quantity: true },
        where: { itemTypeId: a.id, request: { status: "APPROVED" } },
      });
      const available = await prisma.unit.count({ where: { itemTypeId: a.id, status: "AVAILABLE" } });
      expect(reserved._sum.quantity ?? 0, `round ${round}`).toBe(2);
      expect(reserved._sum.quantity ?? 0, `round ${round}`).toBeLessThanOrEqual(available);
    }
  });
});
