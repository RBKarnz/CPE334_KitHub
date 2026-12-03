// Helpers of the NFR-11 scripts (contract SR-03 3.2, 3.3; support for TEST-164 and TEST-165):
// the "_perf" database guard (SR03-D2) and the nearest-rank 95th percentile.
import { describe, expect, it } from "vitest";
import { assertPerfDatabase, databaseName, nearestRank } from "../../scripts/perf-lib.js";

const url = (db: string) => `postgresql://kithub:secret@localhost:5433/${db}?schema=public`;

describe("SR03-D2: perf-seed database guard", () => {
  it("accepts a database whose name ends with _perf", () => {
    expect(assertPerfDatabase(url("kithub_perf"))).toBe("kithub_perf");
  });

  it.each(["kithub", "kithub_test", "kithub_perf_copy", "perf", "kithub-perf"])("refuses %s", (db) => {
    expect(() => assertPerfDatabase(url(db))).toThrow(/must end with "_perf"/);
  });

  it("refuses a missing or unreadable URL", () => {
    expect(() => assertPerfDatabase(undefined)).toThrow(/missing or not a valid/);
    expect(() => assertPerfDatabase("not a url")).toThrow(/missing or not a valid/);
    expect(databaseName("postgresql://u:p@h:5432/")).toBeNull();
  });

  it("never puts the password in the message", () => {
    expect(() => assertPerfDatabase(url("kithub"))).toThrow(expect.objectContaining({ message: expect.not.stringContaining("secret") }));
  });
});

describe("3.3: the 95th percentile of 30 calls is the 29th value (nearest rank)", () => {
  it("picks the 29th of 30, the median as the 15th, and rejects no values", () => {
    const thirty = Array.from({ length: 30 }, (_, i) => i + 1);
    expect(nearestRank(thirty, 95)).toBe(29);
    expect(nearestRank(thirty, 50)).toBe(15);
    expect(nearestRank([7], 95)).toBe(7);
    expect(() => nearestRank([], 95)).toThrow();
  });
});
