# SR-03 evidence (#112): measurement and regression suites (Teerakarn Noiruksa's part)

Plan v1.10 splits SR-03 as follows. Teerakarn Noiruksa builds the measurement scripts and the access and error suites (AC-164 to AC-169). Methipat Mansap builds the walkthrough and the UAT pack (AC-170, AC-171 preparation). Raw output files are kept exactly as recorded (ANSI colours removed).

| File | Commit | What | Result |
| --- | --- | --- | --- |
| `server-suite.txt` | `64b8e66` | Server typecheck and whole suite, with `tests/api/regression/` and `tests/unit/perf-lib.test.ts` | Typecheck clean; 58 files, 467 passed, 0 failed, 0 skipped |
| `server-suite-f13.txt` | `19d78fe` | Server typecheck and whole suite after `staging` with F-13 (#126) came in through F-12, with the two history routes added | Typecheck clean; 60 files, 474 passed, 0 failed, 0 skipped |
| `client-suite.txt` | `64b8e66` | Client whole suite (no client change here) | 129 passed |
| `perf-dryrun-local-node.md`, `.json` | `6dd387a` plus the scripts, before they were committed | **Dry run only**: `perf-measure.ts` against a local `node dist/index.js` on `kithub_perf`, with the F-13 row skipped | Every measured row 200; highest p95 94.1 ms (`GET /api/requests`, Custodian) |
| `perf-release-image-rc1.md`, `.json` | `4006f4e` (release `v1.0.0-rc1`, deployed as `kithub-00014-7sm`) | **TEST-164**: `perf-measure.ts` against the server image built from `4006f4e`, on `kithub_perf` | **Pass**: all 8 rows `200`; highest p95 48.3 ms (`GET /api/requests`, Custodian) |
| `perf-deployed-rc1.md`, `.json`, `deployed-rc1-counts.txt` | `4006f4e` on revision `kithub-00014-7sm` | **TEST-165**: `perf-measure.ts` against the deployed service, with `perf-counts.sql` before and after | **Pass**: all 8 rows `200`; highest p95 64.9 ms (`GET /api/history?borrowerId=`, Custodian); counts equal, no request expired |

Commits on `feature/112-sr03-regression-perf` (stacked on F-12, #128, which is stacked on F-10, #127):

| Commit | What |
| --- | --- |
| `af98d36` | TEST-166 to TEST-168 (`regression/routes.ts`, `regression/access.test.ts`), TEST-169 (`regression/errors.test.ts`), unit test of the script helpers |
| `64b8e66` | `server/scripts/perf-lib.ts`, `perf-seed.ts`, `perf-measure.ts`; `tsconfig.json` includes `scripts`; npm scripts `perf:seed`, `perf:measure` |
| `19d78fe` | F-13 rows in `routes.ts`, the history check in TEST-168 (after #126 merged) |

## TEST-166 to TEST-169: regression over existing behaviour

Contract 8.1 expects these to pass on the first run, and they did: no defect was found, so no Issue was opened.

- `routes.ts` lists 31 routes. 4 are public: health, ready, login, logout. 8 need any signed-in user. 16 are Custodian only and 3 are Borrower only. `GET /requests` is listed twice, once for the normal list and once for `?overdue=true`.
- **Guard (SR03-D4).** It walks the Express router stack of the test app and compares the registered "METHOD /path" set with `routes.ts`, in both directions. As a check, I deleted the `GET /reports/inventory` row by hand and the guard failed with `+ "GET /reports/inventory"`. Then I restored the file (not committed).
- **TEST-167.** Every Custodian-only route is called as a Borrower and every Borrower-only route as a Custodian, and each gives `403`. A snapshot of every table except `sessions` is equal before and after (signing in writes sessions).
- **TEST-168.** For every row marked `owned: "record"`, B2 gets `404` on both of B1's requests, with no name or item type of B1's in the body. For every `owned: "list"` row, the same list as a Custodian contains B1's request (so the check is not empty), and B2's list does not. Nothing changes.
- **TEST-169.** It makes one call per status: `400` (malformed JSON and a schema failure), `401`, `403`, `404`, `409`, `415`, `500` and `404` for an unknown `/api` path. Each body has exactly `code`, `message`, `requestId` and optionally `details`. `requestId` equals `X-Request-Id`, and the body has no stack, Prisma, SQL or file path. The `500` route throws an error whose message contains all of those words, so the check is not empty.

**After F-13 (#110, PR #126) merged (`19d78fe`):**
- When `staging` with F-13 came in, the guard failed and named the two new routes, `GET /history` and `GET /units/:id/history`. This is what SR03-D4 is for. Both routes are now in `routes.ts`:
  - `GET /units/:id/history` is Custodian only, so it is in TEST-166 and TEST-167.
  - `GET /history` needs a signed-in user and is an `owned: "list"` row. Its request IDs are read from `entries[].request.id`.
- A Custodian must send `borrowerId` to `GET /history`, and a Borrower must not send it (F13-D3). So the row has a `custodianUrl`, `/history?borrowerId=<B1>`, for the Custodian's half of TEST-168.
- The test data now has one history entry on each of B1's two requests, because the factories write none. A Custodian's list of B1's history therefore holds both requests. B2's `GET /history` gives `200` and holds neither, and nothing changes.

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

**TEST-164 result (2026-12-03): pass.**
- **Image:** `server/` of `4006f4e` (the merge of #132 on `main`), exported with `git archive` and built locally as `kithub-server:rc1-4006f4e`, image ID `sha256:819abe02…6899`. The deployed image of the same commit has the digest `sha256:64d79e7a…91f8`; both are written in the JSON. A local build has its own ID, but the source is the same commit.
- **How it ran:** the image ran on its own with `docker run` (`NODE_ENV=production`, `TZ=Asia/Bangkok`), with `DATABASE_URL` pointing at `kithub_perf` on the development PostgreSQL. Compose was not used, because its `db` service is a separate database and its `migrate` service seeds the normal accounts. The migrations were applied and `perf:seed` ran first. `PERF_PASSWORD` was a random value made in that shell only.
- **Result:** every row answered `200` on all 30 timed calls. The highest p95 was 48.3 ms (`GET /api/requests` as a Custodian, 197,875 bytes), and the target is 2,000 ms. No row was skipped.

**TEST-165: the deployed revision.**
- A student runs the script in their own shell with one account per role: `PERF_PASSWORD_BORROWER` and `PERF_PASSWORD_CUSTODIAN` (the deployed accounts have different passwords), `PERF_REVISION` and `PERF_LABEL=deployed-rc1`.
- After sign-in it sends only `GET` requests (SR03-D3). The 500 units are never loaded there.
- **Before and after counts (owner Teerakarn Noiruksa, who also runs the measurement).** They are taken with `server/scripts/perf-counts.sql` against the deployed Cloud SQL database `kithub`:
  - **Query:** the file counts requests per state, loans per status, units per status and history entries, and prints the highest history ID. The session is read-only (`default_transaction_read_only`), so the query cannot write. Its last query lists the System `APPROVED` → `EXPIRED` entries written after a given history ID, with each request's current state.
  - **Connection:** through the Cloud SQL Auth Proxy, with the connection string typed only in the runner's own shell. It is never written to a file, a commit or this README, and it is never pasted into a chat.
  - **Steps:**
    1. Before: `psql "<connection>" -v since_id=0 -f server/scripts/perf-counts.sql`. Note the "max history id".
    2. Run `perf-measure` as above.
    3. After: `psql "<connection>" -v since_id=<max history id from step 1> -f server/scripts/perf-counts.sql`.
  - **Expected:** every count is equal before and after, except that each request in the step 3 list moved from `APPROVED` to `EXPIRED`. That list shows one System entry per request, and the history count grows by exactly that number. Sessions are not counted, because signing in writes one (AC-165).
  - **Output file:** both outputs go, unedited, into `deployed-rc1-counts.txt` in this folder, under the headings "Before" and "After". They are followed by one line that states whether the counts match and which request IDs expired.
  - **Result (2026-12-03): pass.** Run by Teerakarn Noiruksa from Google Cloud Shell. The run first checked that `kithub-00014-7sm` had 100% of the traffic, and it read the passwords and the database user from Secret Manager into shell variables only. It measured with `borrower1` and `custodian1`. Every row gave `200` and the highest p95 was 64.9 ms. Before and after give the same 13 counts (history entries 69, max history id 69), and the expiry list is empty, so no request was in an ended pickup window. No `_perf` data was seeded on the deployed database, and Request #4 was not touched.
  - **Checked locally:** the query was run on `kithub_perf`. It gave the counts of 3.2 (1,510 history entries), and a test `DELETE` in the same read-only session was refused.

## Decisions taken (contract reading)

- **`PERF_PASSWORD_BORROWER` and `PERF_PASSWORD_CUSTODIAN`.** They override `PERF_PASSWORD`, because the deployed seed accounts have different passwords per role (contract 3.3 names only `PERF_PASSWORD`). No password is printed or written.
- **History row.** The Borrower for the history row is the one with the most requests in the Custodian's `GET /api/requests`, so the same script works on the deployed data without another variable.
- **`PERF_SKIP`.** It exists only for a dry run before every feature is in, and a skipped row is reported as skipped. The release-candidate runs must not use it.
- **No sign-out.** The script does not sign out, so after sign-in it sends only `GET` requests. Its own sessions are the one write allowed by AC-165.
- **Overdue loans.** The seed's 10 overdue loans are due two days before the run. That keeps the overdue list and report rows non-empty on any day.
