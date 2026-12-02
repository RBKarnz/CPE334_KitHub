# SR-03 evidence (#112): measurement and regression suites (Teerakarn Noiruksa's part)

Plan v1.10 splits SR-03 as follows. Teerakarn Noiruksa builds the measurement scripts and the access and error suites (AC-164 to AC-169). Methipat Mansap builds the walkthrough and the UAT pack (AC-170, AC-171 preparation). Raw output files are kept exactly as recorded (ANSI colours removed).

| File | Commit | What | Result |
| --- | --- | --- | --- |
| `server-suite.txt` | `64b8e66` | Server typecheck and whole suite, with `tests/api/regression/` and `tests/unit/perf-lib.test.ts` | Typecheck clean; 58 files, 467 passed, 0 failed, 0 skipped |
| `client-suite.txt` | `64b8e66` | Client whole suite (no client change here) | 129 passed |
| `perf-dryrun-local-node.md`, `.json` | `6dd387a` plus the scripts, before they were committed | **Dry run only**: `perf-measure.ts` against a local `node dist/index.js` on `kithub_perf`, with the F-13 row skipped | Every measured row 200; highest p95 94.1 ms (`GET /api/requests`, Custodian) |

Commits on `feature/112-sr03-regression-perf` (stacked on F-12, #128, which is stacked on F-10, #127):

| Commit | What |
| --- | --- |
| `af98d36` | TEST-166 to TEST-168 (`regression/routes.ts`, `regression/access.test.ts`), TEST-169 (`regression/errors.test.ts`), unit test of the script helpers |
| `64b8e66` | `server/scripts/perf-lib.ts`, `perf-seed.ts`, `perf-measure.ts`; `tsconfig.json` includes `scripts`; npm scripts `perf:seed`, `perf:measure` |

## TEST-166 to TEST-169: regression over existing behaviour

Contract 8.1 expects these to pass on the first run, and they did: no defect was found, so no Issue was opened.

- `routes.ts` lists 29 routes. 4 are public: health, ready, login, logout. 7 need any signed-in user. 15 are Custodian only and 3 are Borrower only. `GET /requests` is listed twice, once for the normal list and once for `?overdue=true`.
- **Guard (SR03-D4).** It walks the Express router stack of the test app and compares the registered "METHOD /path" set with `routes.ts`, in both directions. As a check, I deleted the `GET /reports/inventory` row by hand and the guard failed with `+ "GET /reports/inventory"`. Then I restored the file (not committed).
- **TEST-167.** Every Custodian-only route is called as a Borrower and every Borrower-only route as a Custodian, and each gives `403`. A snapshot of every table except `sessions` is equal before and after (signing in writes sessions).
- **TEST-168.** For every row marked `owned: "record"`, B2 gets `404` on both of B1's requests, with no name or item type of B1's in the body. For every `owned: "list"` row, the same list as a Custodian contains B1's request (so the check is not empty), and B2's list does not. Nothing changes.
- **TEST-169.** It makes one call per status: `400` (malformed JSON and a schema failure), `401`, `403`, `404`, `409`, `415`, `500` and `404` for an unknown `/api` path. Each body has exactly `code`, `message`, `requestId` and optionally `details`. `requestId` equals `X-Request-Id`, and the body has no stack, Prisma, SQL or file path. The `500` route throws an error whose message contains all of those words, so the check is not empty.

**To do when F-13 (#110, PR #126) merges:**
- Add `GET /history` (signed-in, `owned: "list"`) and `GET /units/:id/history` (Custodian) to `routes.ts`. The guard will fail until they are there.
- In TEST-168, read the request IDs of the history list from its entries.

## TEST-164 and TEST-165: NFR-11 (D-24)

The scripts are ready, and the dry run above shows they work. The measurements that count are made on the release candidate, and their files will be added here.

**TEST-164: release image, 500 units.**
1. Create a database whose name ends with `_perf`, and apply the migrations to it: `DATABASE_URL=…/kithub_perf npx prisma migrate deploy`.
2. Set `PERF_PASSWORD` in your shell, then run `npm run perf:seed` with that `DATABASE_URL`.
   - The script refuses any database not ending with `_perf` (SR03-D2, unit-tested), and it empties that database first.
   - It creates 6 categories, 120 item types, 500 units (400/60/25/15) and 42 users.
   - It creates 300 requests (40/20/30/30/40/130/10 by state), with 60 ACTIVE loans, 10 of them overdue, and 1,510 history entries.
3. Start the `v1.0.0-rc1` image with `docker compose`, with `DATABASE_URL` pointing at `kithub_perf`.
4. Run `npm run perf:measure` with these variables:
   - `PERF_BASE_URL`
   - `PERF_LABEL=release-image-rc1`
   - `PERF_USERNAME_BORROWER=perfborrower01`
   - `PERF_USERNAME_CUSTODIAN=perfcustodian1`
   - `PERF_PASSWORD`
   - `PERF_COMMIT`
   - `PERF_IMAGE=<digest>`
5. It writes `perf-release-image-rc1.md` and `.json` here and exits with 1 on a failure.

**TEST-165: the deployed revision.**
- A student runs the script in their own shell with one account per role: `PERF_PASSWORD_BORROWER` and `PERF_PASSWORD_CUSTODIAN` (the deployed accounts have different passwords), `PERF_REVISION` and `PERF_LABEL=deployed-rc1`.
- After sign-in it sends only `GET` requests (SR03-D3). The 500 units are never loaded there.
- The before and after counts of TEST-165 are taken at that time.

## Decisions taken (contract reading)

- **`PERF_PASSWORD_BORROWER` and `PERF_PASSWORD_CUSTODIAN`.** They override `PERF_PASSWORD`, because the deployed seed accounts have different passwords per role (contract 3.3 names only `PERF_PASSWORD`). No password is printed or written.
- **History row.** The Borrower for the history row is the one with the most requests in the Custodian's `GET /api/requests`, so the same script works on the deployed data without another variable.
- **`PERF_SKIP`.** It exists only for a dry run before every feature is in, and a skipped row is reported as skipped. The release-candidate runs must not use it.
- **No sign-out.** The script does not sign out, so after sign-in it sends only `GET` requests. Its own sessions are the one write allowed by AC-165.
- **Overdue loans.** The seed's 10 overdue loans are due two days before the run. That keeps the overdue list and report rows non-empty on any day.
