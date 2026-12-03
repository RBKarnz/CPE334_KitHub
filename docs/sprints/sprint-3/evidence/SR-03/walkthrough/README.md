# TEST-170 evidence (#112): Sprint 3 walkthrough (Methipat Mansap's part of SR-03)

Contract SR-03 v1.2: AC-170 and TEST-170. The raw output is kept exactly as recorded, with ANSI colours removed.

The suite ran locally against the test database `kithub_test` (PostgreSQL 16 in Docker), using the Playwright set-up of `playwright.config.ts`: the built UI and API on port 3100. The data is synthetic, from `e2e/support/db.ts`.

| File | Commit | What | Result |
| --- | --- | --- | --- |
| `e2e.txt` | `951ce57` (`staging` after #128 and #129, plus this branch) | Whole E2E suite | 7 passed, 0 failed, 0 skipped |

## What TEST-170 covers

`e2e/sprint3-walkthrough.spec.ts` runs one browser session per role. Each step checks the visible text:

1. **Borrower: search the catalog and send a request (F-12, F-04).** The search uses "Search item types". The request is sent from the filtered result.
2. **Custodian: approve and check out (F-10, F-07).** The Custodian approves the request, sees "Pick up by …" on it, then checks it out.
3. **Custodian: Overdue (F-11).** The Overdue page lists only the prepared overdue request.
4. **Custodian: inventory report (F-14).**
5. **Custodian: unit history (F-13).** The unit history opens from the asset tag link on the request detail.
6. **Borrower: History (F-13).** The Borrower's History shows the steps of the request, and the Custodian is shown as "A Custodian".

`e2e/narrow-screens.spec.ts` checks the Sprint 3 pages at 320, 768 and 1440 px. At each width, each page has no page-level horizontal scroll:

- `/catalog?q=sensor`
- `/history` (Borrower)
- `/overdue`
- `/reports/inventory`
- `/history?borrowerId=…`
- `/units/:id/history`

The prepared overdue request comes from `createOverdueRequest` in `e2e/support/db.ts`. It writes a `CHECKED_OUT` request whose `ACTIVE` loan is past due.

## Notes

- TEST-170 is written after F-10 to F-14 are on `staging` (contract 8.1). It checks behaviour that is already built, so there is no RED run.
- The draft (`9b491db`) was first run without the F-12 search step, because F-12 was not merged yet. On 2026-12-03 the whole suite also passed with F-12 `ebf124c` merged in locally. That merge was not committed. This file is the run on `staging` after #128 (F-12) and #129 (SR-03) merged.
- No defect was found, so no Issue was opened.
