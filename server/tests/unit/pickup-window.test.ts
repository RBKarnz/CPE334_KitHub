// TEST-122 (AC-122): the pickup window of D-22 (contract F-10 3.4, F10-D8). The functions are read
// through a loose view of the module, so this file typechecks before F-10 exists and its RED run
// fails on assertions, not in `npm run typecheck`.
import { describe, expect, it } from "vitest";
import * as dueDate from "../../src/domain/due-date.js";

const view = dueDate as unknown as {
  pickupWindowEnd?: (decidedAt: Date) => Date;
  isPickupWindowEnded?: (decidedAt: Date, now: Date) => boolean;
  PICKUP_WINDOW_HOURS?: number;
};

// The eight rows of contract F-10 3.4: approved (ICT), decidedAt (UTC), window end (UTC).
const ROWS: [string, string, string][] = [
  ["Mon 30 Nov 10:00", "2026-11-30T03:00:00.000Z", "2026-12-02T03:00:00.000Z"],
  ["Mon 30 Nov 23:00 (D-22 example)", "2026-11-30T16:00:00.000Z", "2026-12-02T16:00:00.000Z"],
  ["Wed 2 Dec 00:00", "2026-12-01T17:00:00.000Z", "2026-12-03T17:00:00.000Z"],
  ["Thu 3 Dec 10:00 (weekend inside the window)", "2026-12-03T03:00:00.000Z", "2026-12-07T03:00:00.000Z"],
  ["Fri 4 Dec 15:00 (D-22 example)", "2026-12-04T08:00:00.000Z", "2026-12-08T08:00:00.000Z"],
  ["Fri 4 Dec 23:30", "2026-12-04T16:30:00.000Z", "2026-12-08T16:30:00.000Z"],
  ["Sat 5 Dec 10:00 (counts from Mon 00:00)", "2026-12-05T03:00:00.000Z", "2026-12-08T17:00:00.000Z"],
  ["Sun 6 Dec 23:59", "2026-12-06T16:59:00.000Z", "2026-12-08T17:00:00.000Z"],
];

describe("TEST-122 (AC-122): pickupWindowEnd (D-22)", () => {
  it("TEST-122: the window is 48 hours (F10-D8)", () => {
    expect(view.PICKUP_WINDOW_HOURS).toBe(48);
  });

  it.each(ROWS)("TEST-122: approved %s → window end as in 3.4", (_case, decidedAt, end) => {
    expect(typeof view.pickupWindowEnd).toBe("function");
    expect(view.pickupWindowEnd?.(new Date(decidedAt)).toISOString()).toBe(end);
  });

  it("TEST-122: the input Date is not modified", () => {
    const decidedAt = new Date("2026-12-04T08:00:00.000Z");
    view.pickupWindowEnd?.(decidedAt);
    expect(decidedAt.toISOString()).toBe("2026-12-04T08:00:00.000Z");
  });

  it("TEST-122: row 5, isPickupWindowEnded is false 1 ms before the end and true at the end", () => {
    const decidedAt = new Date("2026-12-04T08:00:00.000Z");
    const end = new Date("2026-12-08T08:00:00.000Z").getTime();
    expect(typeof view.isPickupWindowEnded).toBe("function");
    expect(view.isPickupWindowEnded?.(decidedAt, new Date(end - 1))).toBe(false);
    expect(view.isPickupWindowEnded?.(decidedAt, new Date(end))).toBe(true);
  });
});
