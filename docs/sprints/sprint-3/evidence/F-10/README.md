# F-10 evidence (#107)

Raw output files are kept exactly as recorded (ANSI colours removed). Corrections are written here, not in the files.

All suites ran locally on Windows 11 with Node 24 and PostgreSQL 16 in the `kithub-pg` container (database `kithub_test`, guarded by `tests/helpers/test-db-guard.ts`). Baseline on `staging` `4490292` before any F-10 change: server 50 files / 411 passed, client 16 files / 113 passed.

| File | Commit | What | Result |
| --- | --- | --- | --- |
| `red-server.txt` | `e6ef5f9` (tests only) | Server typecheck and whole suite on the pre-change code | Typecheck clean; 20 failed / 412 passed, all assertions |
| `red-client.txt` | `e6ef5f9` (tests only) | Client typecheck and whole suite on the pre-change code | Typecheck clean; 7 failed / 113 passed, all assertions |
| `green-server.txt` | `a9ce42c` | Server typecheck and whole suite | Typecheck clean; 432 passed, 0 failed, 0 skipped |
| `green-client.txt` | `a9ce42c` | Client typecheck, whole suite and production build | 120 passed, 0 failed, 0 skipped; build OK |
| `green-e2e.txt` | `a9ce42c` | Playwright on the built app (`npm run test:e2e`) | 5 passed |
| `screenshots/` | `a9ce42c` | My requests, request detail (Borrower, APPROVED), All requests, request detail (Custodian, EXPIRED) at 375, 768 and 1280 px | Synthetic data in `kithub_test` |

Commits on `feature/107-reservation-expiry`:

| Commit | What |
| --- | --- |
| `e6ef5f9` | RED: TEST-122 to TEST-131 and the helper `tests/helpers/expiry.ts`, tests only |
| `4ccd16e` | GREEN code: `due-date.ts` (pickup window), `request-rules.ts`, `requests/expiry.ts` (new), `requests.service.ts`, `requests.view.ts`, `catalog.service.ts`, `loans.service.ts`; client `PickupNote`, My requests, All requests, request detail, checkout dialog, `theme.css` |
| `a9ce42c` | Older tests revised under contract 8.3 (below) |

## RED: why each failure is valid

- TEST-122: `pickupWindowEnd`, `isPickupWindowEnded` and `PICKUP_WINDOW_HOURS` are read through a loose view of `due-date.ts`, so the failures are `expected 'undefined' to be 'function'` and `expected undefined to be 48`, not an import or type error.
- TEST-123: `pickupBy` is missing (`expected undefined to be '2026-12-08T08:00:00.000Z'`).
- TEST-124, TEST-126, TEST-130: the counts ignore reservations (`[3, 3]` where `[2, 2]` is expected; `200` where `409` is expected; `[200, 200]` where `[200, 409]` is expected).
- TEST-125, TEST-127, TEST-128: `201` or `200` where `409` is expected.
- TEST-129: `APPROVED` where `EXPIRED` is expected.
- TEST-131: the texts "Pick up by …" and "Not picked up by …" are not on the page; the approve dialog closes, so its alert is not found; the Ready for checkout list is not reloaded after a `REQUEST_EXPIRED` (1 call where at least 2 are expected).
- One new test passes on RED: TEST-122 "the input Date is not modified" calls the optional function, which is absent, so it checks nothing yet. It is a guard for the GREEN code.

## Older tests revised (contract F-10 8.3)

No assertion was removed or weakened; each change keeps what the test protects.

| Test | Why it failed with F-10 | Change |
| --- | --- | --- |
| TEST-09, TEST-18 | Exact key lists; contract 5.1 adds `pickupBy` to every request | `pickupBy: null` added to the expected keys |
| TEST-80, TEST-81, TEST-85 | Their `APPROVED` requests are decided on 20 Nov 2026 (`at(1)`, `at(5)`); read on the real clock they are now past the window end and expire | A fixed clock `at(8)` (Fri 20 Nov, 18:00 ICT) for the file, inside every window; only `Date` is faked |
| TEST-86 | The item type had no unit; approval now checks BR-01 (AC-126), so both approvals got `409 ITEM_TYPE_UNAVAILABLE` | One `AVAILABLE` unit in the setup |
| TEST-26 | The request is created `APPROVED`, so it reserves its unit and the count is already 2 before the checkout | The baseline count (3) is read before the request exists; after the checkout it is 2, as AC-26 says |

## Decisions taken while building (contract reading)

- `pickupWindowEnd` and `isPickupWindowEnded` are in `server/src/domain/due-date.ts`, reusing its ICT and weekend helpers instead of a second copy (contract 4.1 names "Domain"; no new module needed).
- An `APPROVED` request without `decidedAt` is never expired and has `pickupBy: null`. Every approval since Sprint 2 sets `decidedAt` (F-06); only test data can have none.
- The Custodian history keeps the existing "What" format, "Request APPROVED → EXPIRED", with "System" as the actor (contract 4.3: "the existing history table").
- `REQUEST_EXPIRED` in the checkout dialog is shown as the dialog's alert and also reloads the Ready for checkout list (as `INVALID_STATE` does), so after closing the dialog the expired request is gone from the list (contract 4.3).
- Catalog management responses (create and edit item type) use the same reserved count but do not run expiry (contract 3.3 "Not applied").
- Two cases were added beyond 8.2: TEST-123 checks `pickupBy: null` for a `PENDING` request (F10-D3), and TEST-124 checks the count is never below 0 when a reserved unit leaves `AVAILABLE` (F10-D2).
- UI: the handoff asks for the `frontend-design` skill; it is not installed in this environment, so the screens follow SDS 5.3 and `theme.css` directly. New CSS is two `kh-*` classes (`kh-request-state`, `kh-pickup`) that use only the existing `--kh-ink` and `--kh-muted` tokens; no new colour, font or library.
