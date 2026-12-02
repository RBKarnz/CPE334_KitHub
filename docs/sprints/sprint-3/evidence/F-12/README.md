# F-12 evidence (#109)

Raw output files are kept exactly as recorded (ANSI colours removed). Corrections are written here, not in the files.

All suites ran locally on Windows 11 with Node 24 and PostgreSQL 16 in the `kithub-pg` container (database `kithub_test`). The branch `feature/109-search-filter` is stacked on F-10 (`feature/107-reservation-expiry`, PR #127), because F12-D3 uses the F-10 available count. Base before F-12: `1c1f8e8` (server 432 passed, client 120 passed).

| File | Commit | What | Result |
| --- | --- | --- | --- |
| `red-server.txt` | `82da7ee` (tests only) | Server typecheck and whole suite on the pre-change code | Typecheck clean; 13 failed / 432 passed |
| `red-client.txt` | `82da7ee` (tests only) | Client typecheck and whole suite on the pre-change code | Typecheck clean; 8 failed / 121 passed |
| `green-server.txt` | `a8a2b09` | Server typecheck and whole suite | Typecheck clean; 445 passed, 0 failed, 0 skipped |
| `green-client.txt` | `a8a2b09` | Client typecheck, whole suite and production build | 129 passed, 0 failed, 0 skipped; build OK |
| `green-e2e.txt` | `a8a2b09` | Playwright on the built app | 5 passed |
| `red-client-review.txt` | `db96314` (tests only) | Client typecheck and whole suite with TEST-148 (f) on the code under review | Typecheck clean; 1 failed / 138 passed |
| `green-client-review.txt` | `18f5df3` | Client typecheck, whole suite and production build after the fix | 139 passed, 0 failed, 0 skipped; build OK |
| `green-e2e-review.txt` | `18f5df3` | Playwright on the built app after the fix | 5 passed |
| `screenshots/` | `a8a2b09` | Catalog with a search, with "Available only", and with no match, at 375, 768 and 1280 px | Synthetic data in `kithub_test` |

Commits on `feature/109-search-filter`:

| Commit | What |
| --- | --- |
| `82da7ee` | RED: TEST-142 to TEST-149, tests only |
| `bbb9de4` | Test fix: TEST-149 (a) waits for the Catalog heading before it looks for "Loading…" (below) |
| `a8a2b09` | GREEN: `catalog.schemas.ts` (`itemTypesQuery`), `catalog.service.ts` (`listItemTypes`), `catalog.routes.ts` (`GET /item-types`); client `api/catalog.ts` (`fetchItemTypes`), `CatalogPage.tsx`, `theme.css` (`kh-filters`) |
| `db96314` | RED after review: TEST-148 (f), test only |
| `18f5df3` | GREEN after review: the search timer effect in `CatalogPage.tsx` also depends on `search`, `categoryId` and `available` |

## RED: why each failure is valid

- Server, TEST-142 to TEST-147 (13 tests): the route `GET /api/item-types` does not exist, so every call is `404` where `200`, `400` or `401` is expected (contract 8.1: "the API tests fail on `404` (route missing)").
- Client, TEST-148 and TEST-149 (8 tests): the filter controls are missing ("Unable to find a label with the text of: Search item types", no `search` role), and the filtered states and texts are missing.
- One client test passes on RED: TEST-148 (e) "a Borrower can request a filtered item type". At `/catalog?q=ard` the old page ignores the query and shows the whole catalog, whose Request button already opens the form. It guards that filtering does not break the button.

## Test fix after RED

TEST-149 (a) first looked for "Loading…" right after render. The sign-in check (`AuthProvider`) shows its own "Loading…" first, which is replaced at once, so `findByText` returned an element that was gone when the assertion ran. The test now waits for the Catalog heading, then checks the list's "Loading…". The fixed test still fails on the pre-change code (checked with the code changes stashed: 8 failed / 1 passed in that file) and passes on GREEN.

## Fix after review (PR #128, Methipat)

The review found that a category or "Available only" chosen within 300 ms of typing was lost. The search timer effect depended only on the typed text, so a pending timer still held the filters of the render in which the user typed. When it fired, it wrote those older filters back to the URL: `?q=ard&category=2` became `?q=ard`, and the select went back to "All categories".

- **RED (`db96314`, test only):** TEST-148 (f) types "ard", chooses category 2 at once, waits 400 ms, and expects `/catalog?q=ard&category=2` with the select still on category 2. It then types "ardu", ticks "Available only", and expects the same after 400 ms. On the code under review it fails at the first check after the wait: `expected '/catalog?q=ard' to be '/catalog?q=ard&category=2'` (`red-client-review.txt`). The other 138 client tests pass.
- **GREEN (`18f5df3`):** the effect now also depends on `search`, `categoryId` and `available`. A filter change re-runs the effect, which clears the pending timer. `update()` already writes the typed text, so after the change `wanted === search` and no new timer starts. A functional `setParams` would not be enough, because the pending timer still holds the old render's call. Result: 139 passed, the build is OK, and E2E has 5 passed.

## Decisions taken while building (contract reading)

- The search uses `ILIKE … ESCAPE '\'` with `%`, `_` and `\` escaped (F12-D1). Prisma's `contains` was not used because its wildcard handling is not documented.
- Validation errors name query fields as the existing middleware does (`query.search`, as `query.status` in TEST-99 and `query.overdue` in TEST-133). The tests accept `search` or `query.search`.
- `GET /api/item-types` runs F-10 expiry first, in one transaction with the read (contract F-10 3.3). Its `availableCount` is the same reserved count as `GET /api/categories` (F12-D3, checked in TEST-144).
- The page always loads `GET /api/categories`: it gives the Sprint 1 view without filters and the names of the Category select. With a filter it also calls `GET /api/item-types` and groups the result by category in the API order.
- Typing replaces the history entry (`replace: true`), so the back button does not step through every letter. The category and "Available only" changes add one entry each.
- A well-formed category in the URL that is not in the list (for example `category=999`) is still selectable as "Category 999", so the select shows what was sent, and the API's `404` is shown with **Clear filters** (F12-D8).
- UI: the `frontend-design` skill is not installed in this environment. The filter bar uses Bootstrap form controls and one new `kh-filters` grid in `theme.css`. It adds no new colour, font or library, and it stacks below 768 px (SR-04).
