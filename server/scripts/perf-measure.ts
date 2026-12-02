// NFR-11 measurement (contract SR-03 3.3, 3.4, D-24; TEST-164 local, TEST-165 deployed). Signs in
// once per role, then sends only GET requests (SR03-D3): per endpoint 5 warm-up calls and 30 timed
// calls one after another, each from request start to the end of the body. Writes a Markdown table
// and JSON, and exits 1 if any call is not 200 or any 95th percentile is above 2,000 ms.
//
//   PERF_BASE_URL=http://localhost:3000 PERF_LABEL=local-rc1 \
//   PERF_USERNAME_BORROWER=perfborrower01 PERF_USERNAME_CUSTODIAN=perfcustodian1 PERF_PASSWORD=… \
//   npx tsx scripts/perf-measure.ts
//
// Passwords come from the shell only (PERF_PASSWORD, or PERF_PASSWORD_BORROWER and
// PERF_PASSWORD_CUSTODIAN when the accounts differ, as on the deployed service) and are never
// printed or written. Optional: PERF_COMMIT, PERF_IMAGE (digest), PERF_REVISION (Cloud Run),
// PERF_OUT_DIR (default docs/sprints/sprint-3/evidence/SR-03), PERF_SKIP (comma-separated row ids,
// only for a dry run before every feature is in; a skipped row is reported as skipped).
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { nearestRank } from "./perf-lib.js";

const WARM_UP = 5;
const TIMED = 30;
const TARGET_P95_MS = 2_000;

type Role = "borrower" | "custodian";
interface Row {
  id: string;
  role: Role;
  /** Path under /api; a function when it needs a value found at run time. */
  path: string | ((ctx: { busiestBorrowerId: number }) => string);
  why: string;
}

/** Contract SR-03 3.4, in order. */
const ROWS: Row[] = [
  { id: "categories", role: "borrower", path: "/categories", why: "Catalog (NFR-11 catalog)" },
  { id: "search", role: "borrower", path: "/item-types?search=Sensor&available=true", why: "Catalog search (F-12)" },
  { id: "loans-custodian", role: "custodian", path: "/loans", why: "Loan list (NFR-11 loan lists)" },
  { id: "loans-borrower", role: "borrower", path: "/loans", why: "Own loans" },
  { id: "requests-custodian", role: "custodian", path: "/requests", why: "All requests" },
  { id: "overdue", role: "custodian", path: "/requests?overdue=true", why: "Overdue list (F-11)" },
  { id: "report", role: "custodian", path: "/reports/inventory", why: "Inventory report (F-14)" },
  { id: "history", role: "custodian", path: ({ busiestBorrowerId }) => `/history?borrowerId=${busiestBorrowerId}`, why: "Borrower history (F-13)" },
];

function env(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === "") throw new Error(`perf-measure: set ${name} in your shell.`);
  return value;
}


async function signIn(base: string, username: string, password: string): Promise<string> {
  const res = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const cookie = res.headers.get("set-cookie")?.split(";")[0];
  if (res.status !== 200 || !cookie) throw new Error(`perf-measure: sign-in as ${username} gave ${res.status}.`);
  return cookie;
}

async function timedGet(url: string, cookie: string) {
  const start = performance.now();
  const res = await fetch(url, { headers: { Cookie: cookie, Accept: "application/json" } });
  const body = await res.arrayBuffer();
  return { ms: performance.now() - start, status: res.status, bytes: body.byteLength, body };
}

async function main() {
  const base = env("PERF_BASE_URL", "http://localhost:3000").replace(/\/$/, "");
  const label = env("PERF_LABEL", "local");
  const shared = process.env.PERF_PASSWORD;
  const cookies: Record<Role, string> = {
    borrower: await signIn(base, env("PERF_USERNAME_BORROWER"), env("PERF_PASSWORD_BORROWER", shared)),
    custodian: await signIn(base, env("PERF_USERNAME_CUSTODIAN"), env("PERF_PASSWORD_CUSTODIAN", shared)),
  };
  const skip = new Set((process.env.PERF_SKIP ?? "").split(",").map((s) => s.trim()).filter(Boolean));

  // The Borrower with the most requests, from the Custodian's list (not timed).
  const all = await timedGet(`${base}/api/requests`, cookies.custodian);
  const items = (JSON.parse(Buffer.from(all.body).toString("utf8")) as { items?: { borrower: { id: number } }[] }).items ?? [];
  const perBorrower = new Map<number, number>();
  for (const r of items) perBorrower.set(r.borrower.id, (perBorrower.get(r.borrower.id) ?? 0) + 1);
  const busiestBorrowerId = [...perBorrower.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? 0;

  const startedAt = new Date().toISOString();
  const results = [];
  for (const row of ROWS) {
    const apiPath = typeof row.path === "string" ? row.path : row.path({ busiestBorrowerId });
    if (skip.has(row.id)) {
      results.push({ id: row.id, role: row.role, path: apiPath, why: row.why, skipped: true });
      continue;
    }
    const url = `${base}/api${apiPath}`;
    for (let i = 0; i < WARM_UP; i++) await timedGet(url, cookies[row.role]);
    const calls = [];
    for (let i = 0; i < TIMED; i++) calls.push(await timedGet(url, cookies[row.role]));
    const times = calls.map((c) => c.ms).sort((a, b) => a - b);
    const statuses = [...new Set(calls.map((c) => c.status))];
    const round = (n: number) => Math.round(n * 10) / 10;
    results.push({
      id: row.id,
      role: row.role,
      path: apiPath,
      why: row.why,
      skipped: false,
      statuses,
      bytes: calls[calls.length - 1].bytes,
      minMs: round(times[0]),
      medianMs: round(nearestRank(times, 50)),
      p95Ms: round(nearestRank(times, 95)),
      maxMs: round(times[times.length - 1]),
      pass: statuses.length === 1 && statuses[0] === 200 && nearestRank(times, 95) <= TARGET_P95_MS,
    });
  }

  const report = {
    label,
    baseUrl: base,
    startedAt,
    finishedAt: new Date().toISOString(),
    node: process.version,
    commit: process.env.PERF_COMMIT ?? null,
    image: process.env.PERF_IMAGE ?? null,
    revision: process.env.PERF_REVISION ?? null,
    method: `${WARM_UP} warm-up and ${TIMED} timed GET calls per endpoint, one after another; p95 = nearest rank (29th of 30); target ≤ ${TARGET_P95_MS} ms`,
    busiestBorrowerId,
    results,
  };
  const measured = results.filter((r) => !r.skipped);
  const ok = measured.every((r) => "pass" in r && r.pass);

  const lines = [
    `# NFR-11 measurement: ${label}`,
    "",
    `- Base URL: ${base}`,
    `- Started: ${startedAt}; finished: ${report.finishedAt}; Node ${process.version}`,
    `- Commit: ${report.commit ?? "-"}; image: ${report.image ?? "-"}; revision: ${report.revision ?? "-"}`,
    `- Method: ${report.method}`,
    `- Result: **${ok ? "PASS" : "FAIL"}**${results.some((r) => r.skipped) ? " (dry run: some rows skipped)" : ""}`,
    "",
    "| Endpoint | Role | Status | Bytes | Min ms | Median ms | p95 ms | Max ms | Pass |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
    ...results.map((r) =>
      "skipped" in r && r.skipped
        ? `| \`GET /api${r.path}\` | ${r.role} | skipped | - | - | - | - | - | - |`
        : `| \`GET /api${r.path}\` | ${r.role} | ${(r as { statuses: number[] }).statuses.join(", ")} | ${(r as { bytes: number }).bytes} | ${(r as { minMs: number }).minMs} | ${(r as { medianMs: number }).medianMs} | ${(r as { p95Ms: number }).p95Ms} | ${(r as { maxMs: number }).maxMs} | ${(r as { pass: boolean }).pass ? "yes" : "**no**"} |`,
    ),
    "",
  ];
  const outDir = process.env.PERF_OUT_DIR ?? path.resolve(process.cwd(), "..", "docs", "sprints", "sprint-3", "evidence", "SR-03");
  await mkdir(outDir, { recursive: true });
  await writeFile(path.join(outDir, `perf-${label}.md`), lines.join("\n"));
  await writeFile(path.join(outDir, `perf-${label}.json`), `${JSON.stringify(report, null, 2)}\n`);
  console.log(lines.join("\n"));
  console.log(`perf-measure: wrote perf-${label}.md and perf-${label}.json to ${outDir}`);
  if (!ok) process.exit(1);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
