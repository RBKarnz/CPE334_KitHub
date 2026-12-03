// Helpers of the NFR-11 scripts (contract SR-03 3.2, 3.3), kept apart so they can be unit-tested.
//
// SR03-D2 (contract SR-03 3.2): the performance seed runs only on a database whose name ends with
// "_perf", the same guard idea as the test database (`_test`, SDS 9.1). Never prints the URL.

/** The database name of a PostgreSQL URL, or null when the URL cannot be read. */
export function databaseName(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const name = decodeURIComponent(new URL(url).pathname.replace(/^\//, ""));
    return name.length > 0 ? name : null;
  } catch {
    return null;
  }
}

/** Returns the database name, or throws when it does not end with "_perf". */
export function assertPerfDatabase(url: string | undefined): string {
  const name = databaseName(url);
  if (name === null) throw new Error("perf-seed: DATABASE_URL is missing or not a valid PostgreSQL URL.");
  if (!name.endsWith("_perf"))
    throw new Error(`perf-seed: refusing to run on database "${name}": the name must end with "_perf" (SR03-D2).`);
  return name;
}

/** Nearest-rank percentile of ascending values: p95 of 30 calls is the 29th value (3.3). */
export function nearestRank(sorted: number[], p: number): number {
  if (sorted.length === 0) throw new Error("nearestRank: no values");
  return sorted[Math.min(sorted.length, Math.max(1, Math.ceil((p / 100) * sorted.length))) - 1];
}
