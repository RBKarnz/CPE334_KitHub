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
- F13-D5 (apply expiry before the Borrower history is read) is not in this branch: F-10 (#107), which adds `expireEndedRequests`, is not on `staging` yet. It is one call at the start of `GET /api/history`, added when F-10 is merged; no F-13 test depends on it (TEST-152 inserts its System entry directly, as contract 8.1 allows).
- The detail fields for a role-dependent `borrowerId` error are named `query.borrowerId`, as the strict schema names query fields (`query.overdue` in TEST-133). The tests accept `borrowerId` or `query.borrowerId`.
- Screenshots of `/history` (Borrower and Custodian), `/units/:id/history` and the request detail links at 375, 768 and 1280 px are in `docs/sprints/sprint-3/img/f13/`. Every page has 0 px horizontal overflow at the three widths. The data is local synthetic data on a development database, never production.
