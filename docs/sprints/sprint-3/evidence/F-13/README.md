# F-13 evidence (#110)

Raw output files are kept exactly as recorded (ANSI colours removed). Corrections are written here, not in the files.

Every suite ran locally against the test database `kithub_test` (PostgreSQL 16 in Docker); E2E used the Playwright set-up of `playwright.config.ts` (built UI and API on port 3100).

| File | Commit | What | Result |
| --- | --- | --- | --- |
| `red-server.txt` | `6128d9c` (tests only) | Server typecheck and whole suite on the pre-change code | Typecheck clean; 6 failed / 411 passed, all assertions (`404` where `200`, `400` or `403` is expected: the routes do not exist) |
| `red-client.txt` | `6128d9c` (tests only) | Client typecheck and whole suite on the pre-change code | Typecheck clean; 11 failed / 122 passed, all assertions (no History link, no `/history` or `/units/:id/history` page, no links from the request detail or Manage catalog) |
| `green-server.txt` | `f947c04` | Server typecheck and whole suite | Typecheck clean; 417 passed, 0 failed |
| `green-client.txt` | `f947c04` | Client typecheck and whole suite | 133 passed, 0 failed, 0 skipped |
| `green-e2e.txt` | `f947c04` | Whole E2E suite | 5 passed |

Commits on `feature/110-history-views`:

| Commit | What |
| --- | --- |
| `6128d9c` | RED: TEST-150 to TEST-157, tests only |
| `ebb5969` | Test fix: TEST-155 describes a loan entry with the loan's condition only on its return entry |
| `f947c04` | GREEN code: `server/src/features/history/`, `app.ts`; client `api/history.ts`, `historyText.ts`, `pages/history/`, routes, nav, request detail and Manage catalog links |

Notes:

- TEST-155 is the one test that changed after RED. On the GREEN code it failed with `5 LOAN CREATED -→ACTIVE DAMAGED` where `5 LOAN CREATED -→ACTIVE` was expected: the test's helper appended `loan.returnCondition` to every `LOAN` entry, but contract 3.4 makes `loan` the loan as it is now, so its checkout entry also carries the final condition `DAMAGED`. The contract's expected list names the condition on the return entry only, so `ebb5969` appends it only when `toStatus` is `RETURNED`. The entries, their order and the count are unchanged. The client uses the return entry's own `details.condition` for "returned, damaged", with the loan's field as a fallback.
- F13-D5 (apply expiry before the Borrower history is read) was not in the first GREEN commit, because F-10 (#107) was not on the branch. It is added below, after F-10 was merged in.
- The detail fields for a role-dependent `borrowerId` error are named `query.borrowerId`, as the strict schema names query fields (`query.overdue` in TEST-133). The tests accept `borrowerId` or `query.borrowerId`.
- Screenshots of `/history` (Borrower and Custodian), `/units/:id/history` and the request detail links at 375, 768 and 1280 px are in `docs/sprints/sprint-3/img/f13/`. Every page has 0 px horizontal overflow at the three widths. The data is local synthetic data on a development database, never production.

## F13-D5 after merging F-10 (#107)

`4f6e872` merges `feature/107-reservation-expiry` into this branch. Conflicts were in the request list rows (the F-11 `kh-badges` span now sits inside the F-10 `kh-request-state` column, so the Overdue marker and "Pick up by …" both show), the request detail (the overdue due line, then the pickup line), `requests.ts` (both `overdue` and `pickupBy`) and the versioned docs. The merged tree passed server 438 and client 140 before any F-13 change.

| File | Commit | What | Result |
| --- | --- | --- | --- |
| `red-server-d5.txt` | `e8599c8` (test only) | Server typecheck and whole suite with the new TEST-152 (F13-D5) case | Typecheck clean; 1 failed / 438 passed: the Borrower history had 1 entry where 2 were expected (no System expiry entry) |
| `green-server-d5.txt` | `73bf551` | Server typecheck and whole suite | Typecheck clean; 439 passed |
| `green-client-d5.txt` | `73bf551` | Client typecheck and whole suite | 140 passed |
| `green-e2e-d5.txt` | `73bf551` | Whole E2E suite | 5 passed |

- `GET /api/history` now runs `expireEndedRequests` and the read in one transaction (default isolation, as the F-10 reads). `GET /api/units/:id/history` does not expire anything; the same test checks that the request stays `APPROVED` after it.
- `docs/sprints/sprint-3/img/f13/merge-*` show My requests and All requests with an overdue request (Checked out + Overdue) and an approved one (Approved, "Pick up by …") at 375, 768 and 1280 px; 0 px horizontal overflow.

## Unit history: Condition of an ACTIVE loan (after #126)

At 320 px the TEST-170 screenshots of `/units/:id/history` (PR #130) showed a loan card ending in a bare "Condition:" label. An `ACTIVE` loan has no `returnCondition`, and the cell was empty. Contract 4.3 names the column but not its empty value, so the cell now says "Not returned yet" in secondary text, in the same style as "On loan" in the Returned column. A returned loan still shows "Good" or "Damaged".

| File | Commit | What | Result |
| --- | --- | --- | --- |
| `red-client-condition.txt` | `268595e` (test only) | Client typecheck and whole suite with the new TEST-157 (a) case | Typecheck clean; 1 failed / 150 passed: the Condition cell of the `ACTIVE` loan was empty |
| `green-client-condition.txt` | `7157d4c` | Client typecheck, whole suite and production build | 151 passed; build OK |

No server change. CI runs the server and E2E suites on the PR.
