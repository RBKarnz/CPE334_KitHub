# KitHub: Feature Inventory

| Field | Value |
| --- | --- |
| Version | 1.23 |
| Date | 2026-12-03 |
| Source requirements | `docs/srs.md` v1.7 (FR-01 to FR-30, BR-01 to BR-17, NFR-01 to NFR-12) |
| Traceability | `docs/traceability.md` |
| Authors | Teerakarn Noiruksa (67070501062), Methipat Mansap (67070501071) |

## 1. How to read this document

- A **feature** (`F-xx`) is a user-visible slice that is specified in its own engineering contract and built on its own branch.
- A **system responsibility** (`SR-xx`) is work that no single feature owns: the platform, delivery and hardening. It is built once and then kept true by every feature.
- Feature and SR IDs, boundaries, dependencies and sprints are the same as in `docs/sprints/plan.md` section 3. A change to either document must change both in the same PR.
- Sprint 1 features list their planned acceptance criteria (`AC-xx`) and tests (`TEST-xx`). Their contracts (#14, #15, #16) adopt these IDs; any change is recorded in the contract's version history and in section 5 of `docs/traceability.md`.
- Sprint 2 and Sprint 3 features have a sprint allocation now. Their AC and tests are written in their contracts before implementation.
- **ID numbering.** AC-n is verified by TEST-n, and each number is used once across AC and TEST. A number may hold a test with no AC of the same number: the system checks TEST-27 to TEST-32 and TEST-53, and supporting tests such as a unit test of a domain function that serves AC numbered elsewhere. A number never holds an AC whose TEST-n verifies something else. Sprint 1 contracts written in parallel take fixed blocks: F-02 (#15) adds AC and tests from 33 to 40, F-03 (#16) uses 41 to 49 for its AC and 50 to 52 for supporting tests. Every later addition, including an F-02 addition that does not fit its block, takes the next free number above the highest AC or TEST on `staging` and claims it in its PR description.
- **Regression tests for UAT findings.** A test added for a UAT finding that checks an existing AC again takes that AC's TEST number with a letter suffix, for example TEST-11b for #68 (section 4.6). It verifies the same AC as TEST-n, so it takes no new number and sits next to the test it extends; the finding's Issue is in its name. A letter in parentheses, such as TEST-41 (b), still names a case of one test, not a separate test.

## 2. Features

| ID | Feature | Description | FR | BR enforced | NFR verified | Depends on | Sprint |
| --- | --- | --- | --- | --- | --- | --- | --- |
| F-01 | Sign-in, sign-out, current user and roles | Sign in with a seeded account, sign out, show the current user and role; session lifecycle, password hashing and the server-side role check that later features reuse | FR-01, FR-02, FR-03 | BR-05, BR-17 | NFR-01, NFR-02, NFR-03, NFR-04 | SR-01 | 1 |
| F-02 | Browse catalog and borrow request | Browse categories and item types with availability; a Borrower requests one unit of one item type and sees their own requests | FR-04, FR-07, FR-08 | BR-01, BR-04, BR-05, BR-16, BR-17 | NFR-02, NFR-09, NFR-12 | F-01 | 1 |
| F-03 | Checkout and active loan | A Custodian views pending requests and checks out a chosen available unit, creating an active loan | FR-09, FR-16 | BR-02, BR-03, BR-16 | NFR-02, NFR-05, NFR-09, NFR-12 | F-01, F-02 | 1 |
| F-04 | Multi-line requests and item type detail | Item type details with limits and availability; requests with several lines and one loan length, capped by the smallest maximum among their item types | FR-05, FR-10 | BR-01, BR-04, BR-06, BR-07, BR-08, BR-17 | NFR-10 | F-02 | 2 |
| F-05 | Edit and cancel requests | A Borrower edits a pending request and cancels a pending or approved request | FR-11, FR-12 | BR-01, BR-04, BR-07, BR-08, BR-10, BR-16, BR-17 | NFR-09 | F-04 | 2 |
| F-06 | Approve and reject requests; all-requests view | A Custodian lists and filters all requests, and approves or rejects a whole request with a reason | FR-13, FR-14, FR-30 | BR-09, BR-16 | NFR-02, NFR-09 | F-02 | 2 |
| F-07 | Multi-unit checkout and loan lists | Checkout assigns one available unit per quantity to an approved request and replaces F-03's checkout; a Borrower sees their own active loans and a Custodian sees all active loans | FR-17, FR-18, FR-19 | BR-02, BR-03, BR-06, BR-08, BR-11, BR-12 | NFR-05 | F-03, F-04, F-06 | 2 |
| F-08 | Returns: return all and early return | Return all units of a request with a condition per unit, or return one unit early; damaged units go to maintenance | FR-20, FR-21 | BR-11, BR-16 | NFR-09 | F-07 | 2 |
| F-09 | Catalog management | Manage categories, item types and their limits, add units, repair and retire units | FR-23, FR-24, FR-25, FR-26 | BR-07, BR-08, BR-11, BR-12, BR-16 | NFR-02 | F-02 | 2 |
| F-10 | Reservation and expiry of approved requests | Approved requests reserve their quantities and expire 48 hours after approval if not picked up | FR-15 | BR-01 (reserved units), BR-13, BR-16 | NFR-05, NFR-09 | F-06, F-07; Q-07, Q-09 settled | 3 |
| F-11 | Overdue status and borrowing limits | Overdue status and list; 5-unit limit per Borrower; overdue Borrowers cannot request | FR-22 | BR-14, BR-15 | - | F-07, F-08; D-20 | 3 |
| F-12 | Search and filter the catalog | Search item types by name and filter by category and availability | FR-06 | - | NFR-11 | F-02 | 3 |
| F-13 | History per unit and per Borrower | History per unit for Custodians; history per Borrower for the Borrower and for Custodians | FR-27, FR-28 | BR-05, BR-16 | NFR-02 | F-08, F-09 | 3 |
| F-14 | Inventory summary report | Unit counts per state, active loans and overdue requests per item type | FR-29 | - | NFR-11 | F-09, F-11 | 3 |

## 3. System responsibilities and cross-cutting rules

### 3.1 System responsibilities

| ID | Responsibility | Requirements | Issues | Sprint |
| --- | --- | --- | --- | --- |
| SR-01 | Platform foundation: project skeleton, configuration, JSON error handling, health and readiness, migrations and seed (SDS sections 4.8, 6.5, 6.7, 9.1) | NFR-06, NFR-07, NFR-08 | #13 | 1 |
| SR-02 | Delivery: Docker image, CI on PRs, deployment to GCP, persistence across redeploys (SDS sections 9.5 to 9.7) | NFR-06 (redeploy), NFR-07 (Secret Manager) | #1 to #9 (Lab 5) | 2 (by 15 Nov) |
| SR-03 | Hardening: performance measurement, permission and error regression suite, UAT and maintenance defects | NFR-11; re-verifies NFR-01, NFR-02, NFR-08 | Created in Sprint 3 | 3 |
| SR-04 | UI polish: one shared visual style (theme on Bootstrap 5 CSS variables, one self-hosted font, icons, logo) for every Sprint 1 screen at every width from 320 to 1440 px, with the narrow layout (two-row navigation bar, table rows as cards) below 768 px; visual only, no behavior, API or contract text change (SDS 5.3 "Visual style") | None new; keeps NFR-12 and the SDS 5.3 accessibility rules. Regression check for #38: TEST-53 (section 4.4) | #34, #38; TEST-53 in #20 | 1 |

### 3.2 Cross-cutting rules

These rules are established by the Sprint 1 features and then kept by every later feature that touches them. Each later contract lists its own AC for them.

| Rule | Requirements | Established by | Kept by |
| --- | --- | --- | --- |
| Access control: server-side role checks and record ownership | BR-05, NFR-01, NFR-02 | F-01 (mechanism); F-02 and F-03 apply it | Every feature; regression suite in SR-03 |
| Audit history: append-only history of state changes and request edits | BR-16, NFR-09 | F-02 (request creation), F-03 (checkout) | Every feature that changes state or edits a request |
| List states: loading, empty and error states | NFR-12 | F-02 (catalog, my requests), F-03 (pending requests) | Every feature that adds a list |

## 4. Sprint 1 acceptance criteria and planned tests

Test levels: **Unit** (domain logic), **API** (HTTP + database), **Integration** (database behavior, concurrency), **UI** (component), **E2E** (browser through UI, API and database).

### 4.1 F-01 Authentication and session (contract #14)

| AC | Expected outcome | Requirements | Test | Level |
| --- | --- | --- | --- | --- |
| AC-01 | A seeded user signs in with a valid username and password; a session starts and the current-user call returns their display name and role | FR-01, FR-03 | TEST-01 | API |
| AC-02 | Sign-in with an unknown username or a wrong password is rejected with the same generic message, and no session starts | FR-01 | TEST-02 | API |
| AC-03 | After sign-out, a request that reuses the old session is treated as not signed in | FR-02, NFR-04 | TEST-03 | API |
| AC-04 | A new session expires 8 hours after sign-in (D-18), and a request that carries a session whose expiry has passed is rejected as not signed in and returns no data. The test stores a session with its expiry in the past, so no clock control is needed | NFR-04 | TEST-04 | API |
| AC-05 | A protected operation called without a valid session is rejected and returns no private data | NFR-01 | TEST-05 | API |
| AC-06 | A Borrower who calls a Custodian-only operation (record checkout, list the units of an item type) is rejected and nothing changes | NFR-02 | TEST-06 | API |
| AC-07 | Stored passwords are salted hashes from an adaptive algorithm: no value equals its plain text, the value shows the algorithm and cost, and two accounts with the same password have different values | NFR-03 | TEST-07 | Unit |

### 4.2 F-02 Catalog and borrow request (contract #15, `docs/sprints/sprint-1/F-02-request.md`)

| AC | Expected outcome | Requirements | Test | Level |
| --- | --- | --- | --- | --- |
| AC-08 | A signed-in user sees categories, their item types and the available unit count of each | FR-04 | TEST-08 | API |
| AC-09 | A Borrower requests one unit of an item type with available units; the request is stored as `PENDING` and its owner is the signed-in Borrower | FR-07, BR-05 | TEST-09 | API |
| AC-10 | A request for an item type with 0 available units is rejected and nothing is stored | BR-01 | TEST-10 | Unit + API |
| AC-11 | A Borrower with an open request for an item type cannot create a second request for the same item type | BR-04 | TEST-11, TEST-11b (#68) | Unit + API |
| AC-12 | A request that names another Borrower as its owner is rejected | BR-05 | TEST-12 | API |
| AC-13 | A Borrower's request list contains only their own requests, each with its lines, state and creation time, and they can open each one to see its details | FR-08 | TEST-13 | API |
| AC-14 | A Borrower who opens another Borrower's request by ID is rejected and receives none of its fields | BR-05, NFR-02 | TEST-14 | API |
| AC-15 | A Custodian who creates a request is rejected and nothing is stored | BR-17, NFR-02 | TEST-15 | API |
| AC-16 | Creating a request writes a history entry with the Borrower as actor and a timestamp | BR-16, NFR-09 | TEST-16 | Integration |
| AC-17 | The catalog and the Borrower's request list show a loading, an empty and an error state | NFR-12 | TEST-17 | UI |
| AC-33 | A call without a valid session to the catalog, request creation, the request list or a request's detail is rejected with `401 UNAUTHENTICATED`, returns no catalog or request data, and nothing is stored | NFR-01 | TEST-33 | API |
| AC-34 | A create body that fails the schema (missing `lines`, zero or more than 10 lines, a repeated item type, a `quantity` that is not an integer from 1 to 10, a non-integer or non-positive `itemTypeId`, a missing or out-of-range `loanDays`, an unknown field such as `borrowerId`) is rejected with `400 VALIDATION_FAILED` naming each problem in `details`, and nothing is stored (revised by F-04 8.4, F04-D9; Sprint 1 text in `docs/traceability.md` 5.2) | FR-07, FR-10 | TEST-34 | API |
| AC-35 | A create with an `itemTypeId` that does not exist is rejected with `404 NOT_FOUND` naming `lines[0].itemTypeId`, and nothing is stored | FR-07 | TEST-35 | API |
| AC-36 | BR-04 blocks only the Borrower's own open requests with the same item type: with an open request for item type A, the Borrower can still request item type B; after their request for A is `CHECKED_OUT`, they can request A again; another Borrower's open request for A does not block them | BR-04 | TEST-36 | API |
| AC-37 | Two simultaneous create calls by the same Borrower for the same item type store exactly one request; the other is rejected with `409 DUPLICATE_OPEN_REQUEST` | BR-04 | TEST-37 | Integration |
| AC-38 | When the item type has 0 available units and the Borrower already has an open request for it, the rejection is `409 DUPLICATE_OPEN_REQUEST`; each `409` message names the item type, and the duplicate message also names the open request | BR-01, BR-04 | TEST-38 | Unit + API |
| AC-39 | A Borrower's list holds their own requests in every state, newest first, and `?status=PENDING` narrows it to their own pending requests; a Custodian's list is oldest first; an unknown `status` or query parameter, or a non-integer request ID, gives `400 VALIDATION_FAILED`; a request ID that does not exist gives `404 NOT_FOUND` in the same form as another Borrower's request: the same `code`, only the `error` object, and the message "Request <id> does not exist." with the requested ID | FR-08, BR-05 | TEST-39 | API |
| AC-40 | In the catalog, a Borrower's Request button is disabled with "None available" when the count is 0; pressing an enabled button opens the new request form with that item type (F04-D5); a Custodian sees no Request button (revised by F-04 8.4, F04-D9; Sprint 1 text in `docs/traceability.md` 5.2) | FR-07, FR-10, BR-01, BR-17 | TEST-40 | UI |

AC-33 to AC-40 with TEST-33 to TEST-40 were added by the F-02 contract (`docs/traceability.md` 5.2). Numbers 33 to 40 are the block reserved for F-02 while the Sprint 1 contracts are written in parallel; F-03 uses 41 to 52 (PR #28).

### 4.3 F-03 Checkout and active loan (contract #16, `docs/sprints/sprint-1/F-03-checkout.md`)

| AC | Expected outcome | Requirements | Test | Level |
| --- | --- | --- | --- | --- |
| AC-18 | A Custodian sees every `PENDING` request with its Borrower, line and creation time | FR-09 | TEST-18 | API |
| AC-19 | A Custodian checks out an `AVAILABLE` unit of the requested item type; one `ACTIVE` loan is created with the due date of F-03 contract 3.4 (since #71: 17:00 ICT on a business day, from the item type's maximum loan length; before #71: checkout time + the item type's maximum loan length), the unit becomes `ON_LOAN` and the request becomes `CHECKED_OUT` | FR-16, D-21 | TEST-19, TEST-50, TEST-51 | API + Unit |
| AC-20 | Checkout is rejected, no loan is created, the request stays `PENDING` and every unit keeps its state in both cases: (a) the chosen unit is not `AVAILABLE`; (b) no unit of the item type is `AVAILABLE` (D-17), so the unit list for the item type has no `AVAILABLE` unit and checkout with any of its units is rejected | FR-16, BR-02 | TEST-20, TEST-51 | API + Unit |
| AC-21 | Checkout with a unit of a different item type is rejected and no loan is created | BR-02 | TEST-21 | API |
| AC-22 | Two simultaneous checkouts of the same unit produce exactly one `ACTIVE` loan; the other checkout is rejected | BR-03, NFR-05 | TEST-22, TEST-52 | Integration + Unit |
| AC-23 | Checkout writes history entries for the request, the unit and the loan, with the Custodian as actor and a timestamp | BR-16, NFR-09 | TEST-23 | Integration |
| AC-24 | The data layer rejects any update or delete of a history entry | BR-16 | TEST-24 | Integration |
| AC-25 | The Custodian's pending request list shows a loading, an empty and an error state | NFR-12 | TEST-25 | UI |
| AC-26 | After checkout, the Borrower sees their request as `CHECKED_OUT` and the item type's available count has dropped by one | FR-08, FR-16 | TEST-26 | API |
| AC-41 | A call without a valid session to the pending list, the unit list or checkout is rejected with `401 UNAUTHENTICATED`, returns no request, unit or loan data, and nothing changes | NFR-01 | TEST-41 | API |
| AC-42 | Checkout of a request ID that does not exist is rejected with `404 NOT_FOUND` and nothing changes | FR-16 | TEST-42 | API |
| AC-43 | Checkout of a request that is not `PENDING` (already `CHECKED_OUT`) is rejected with `409 INVALID_STATE`; the request keeps its state and its one loan, and nothing else changes | FR-16 | TEST-43, TEST-51 | API + Unit |
| AC-44 | A checkout body that fails the schema (unknown field, missing `units`, a non-integer or non-positive ID, zero entries or two entries) is rejected with `400 VALIDATION_FAILED` naming each problem in `details`, and nothing changes | FR-16 | TEST-44 | API |
| AC-45 | Checkout whose `lineId` is a line of another request is rejected with `400 VALIDATION_FAILED` naming `units[0].lineId`; neither request changes and no loan is created | FR-16, BR-02 | TEST-45 | API |
| AC-46 | Checkout with a `unitId` that does not exist is rejected with `404 NOT_FOUND` naming `units[0].unitId`; the request stays `PENDING` and nothing changes | FR-16, BR-02 | TEST-46 | API |
| AC-47 | Two simultaneous checkouts of the same request with two different `AVAILABLE` units produce exactly one loan; the other checkout is rejected with `409 INVALID_STATE` and its unit stays `AVAILABLE` | FR-16 | TEST-47 | Integration |
| AC-48 | A Custodian who lists the units of an item type with `status=AVAILABLE` receives only that item type's `AVAILABLE` units, ordered by asset tag; an unknown item type gives `404 NOT_FOUND` and an invalid `status` gives `400 VALIDATION_FAILED` | FR-16, D-17 | TEST-48 | API |
| AC-49 | In the checkout dialog the Custodian chooses one of the listed `AVAILABLE` units and confirms with a button that names the request and the unit. With no unit available, the dialog says so and sends no checkout. A `409` is shown as an alert with the API message and the unit list is fetched again. On success the dialog shows the asset tag and due date and the request leaves the pending list | FR-16, D-17 | TEST-49 | UI |
| AC-54 | A checkout on a business day before 16:00 ICT gets `dueAt` = checkout date + `maxLoanDays` at 17:00 ICT, when that date is a business day | FR-16, D-21 | TEST-54 | Unit + API |
| AC-55 | Cutoff boundary: a checkout at 15:59:59 ICT counts from the checkout date; at 16:00:00 ICT it counts from the next business day | FR-16, D-21 | TEST-55 | Unit |
| AC-56 | A due day that falls on Saturday or Sunday moves to the following Monday at 17:00 ICT | FR-16, D-21 | TEST-56 | Unit |
| AC-57 | A checkout on Saturday or Sunday counts from the following Monday | FR-16, D-21 | TEST-57 | Unit |
| AC-58 | Before confirming, the checkout dialog shows the due date that a checkout now would get, and with the same server time the stored `dueAt` equals it; the preview endpoint answers a Borrower with `403`, no session with `401`, an unknown item type with `404`, and writes nothing | FR-16, D-21, NFR-01, NFR-02 | TEST-58 | API + UI |
| AC-59 | Loans that existed before the change keep their stored `dueAt`; the change adds no migration and recalculates nothing | FR-16, D-21 | TEST-59 | Integration + manual |
| AC-60 | The Borrower's request detail shows the stored `dueAt` in ICT ("Due 20 Nov 2026, 17:00") | FR-08, FR-16 | TEST-60 | UI |

AC-41 to AC-49 with TEST-41 to TEST-49, and the supporting tests TEST-50 (unit test of the due-date rule, D-16), TEST-51 (unit test of the F-03 state transitions) and TEST-52 (unit test of the unique-violation conversion), were added by the F-03 contract (`docs/traceability.md` 5.2). The F-03 cases of AC-06 (a Borrower calling the unit list or checkout) are TEST-41 (b), as the F-01 contract (section 8.1) states.

AC-54 to AC-60 with TEST-54 to TEST-60 were added by change request #71 (Lab 7, F-03 contract v1.3 section 7.3; block claimed in #71, Sprint 2 contracts start at 62). AC-19 keeps its number; its due-date wording and the expected values of TEST-19, TEST-49 and TEST-50 were revised for D-21, because the requirement changed.

#### 4.3.1 F-03 results (#19)

Automated tests only; the manual checks are in `docs/sprints/sprint-1/manual-test-guide.md` (MT-11 to MT-17). Tested commit `1891aa0` on 2026-11-06: `npm test` in `server/` 160 passed, 0 failed, 0 skipped (26 files, against `kithub_test`); `npm test` in `client/` 39 passed, 0 failed, 0 skipped (5 files). TDD: the server tests failed on `8a03ecd` and the UI tests on `7b19841`, before the implementation commits.

| AC | Planned test | Test file | Test names | Result on `1891aa0` |
| --- | --- | --- | --- | --- |
| AC-18 | TEST-18 | `server/tests/api/pending-requests.test.ts` | "TEST-18: lists every Borrower's PENDING requests oldest first …" | Pass (1 test) |
| AC-19 | TEST-19, TEST-50, TEST-51 | `server/tests/api/checkout.test.ts`, `server/tests/unit/due-date.test.ts`, `server/tests/unit/transitions.test.ts` | "TEST-19: checking out an AVAILABLE unit …", "TEST-19: … maxLoanDays 3 …"; "TEST-50 (a)" to "(e)"; "TEST-51 (a)" | Pass (2 + 8 + 3 tests) |
| AC-20 | TEST-20, TEST-51 | `server/tests/api/checkout.test.ts`, `server/tests/unit/transitions.test.ts` | "TEST-20 (a)", "(b)", "(c)"; "TEST-51 (b)" | Pass (3 + 6 tests) |
| AC-21 | TEST-21 | `server/tests/api/checkout.test.ts` | "TEST-21 (a)", "TEST-21 (b)" | Pass (2 tests) |
| AC-22 | TEST-22, TEST-52 | `server/tests/api/checkout-concurrency.test.ts`, `server/tests/unit/checkout-errors.test.ts` | "TEST-22 (a): two simultaneous checkouts … 5 rounds", "TEST-22 (b)"; "TEST-52 (a)" to "(c)" | Pass (2 + 3 tests) |
| AC-23 | TEST-23 | `server/tests/api/checkout-history.test.ts` | "TEST-23: exactly three entries …" | Pass (1 test) |
| AC-24 | TEST-24 | `server/tests/api/checkout-history.test.ts` | "TEST-24 (a)", "TEST-24 (b)", "TEST-24: patch …", "TEST-24: delete …" | Pass (4 tests) |
| AC-25 | TEST-25 | `client/tests/PendingRequestsPage.test.tsx` | "TEST-25 (a)" to "(d)", "TEST-25: rows keep the API order" | Pass (5 tests) |
| AC-26 | TEST-26 | `server/tests/api/checkout.test.ts` | "TEST-26: Borrower sees CHECKED_OUT …" | Pass (1 test) |
| AC-41 | TEST-41 (a) | `server/tests/api/checkout-access.test.ts` | "TEST-41 (a): … with no cookie …", "… with a signed-out session cookie …" (3 endpoints each) | Pass (6 tests) |
| AC-06 (F-03 cases) | TEST-41 (b) | `server/tests/api/checkout-access.test.ts` | "TEST-41 (b): … as a Borrower is 403 …" (unit list, checkout) | Pass (2 tests) |
| AC-42 | TEST-42 | `server/tests/api/checkout.test.ts` | "TEST-42 (a)", "TEST-42 (b)" | Pass (2 tests) |
| AC-43 | TEST-43, TEST-51 | `server/tests/api/checkout.test.ts`, `server/tests/unit/transitions.test.ts` | "TEST-43: checking out a CHECKED_OUT request again …"; "TEST-51 (b)" | Pass (1 + 6 tests) |
| AC-44 | TEST-44 | `server/tests/api/checkout.test.ts` | "TEST-44 (a)" to "(h)" | Pass (9 tests) |
| AC-45 | TEST-45 | `server/tests/api/checkout.test.ts` | "TEST-45 (a)", "TEST-45 (b)" | Pass (2 tests) |
| AC-46 | TEST-46 | `server/tests/api/checkout.test.ts` | "TEST-46 (a)", "TEST-46 (b)" | Pass (2 tests) |
| AC-47 | TEST-47 | `server/tests/api/checkout-concurrency.test.ts` | "TEST-47: two simultaneous checkouts of one request … 5 rounds" | Pass (1 test) |
| AC-48 | TEST-48 | `server/tests/api/units.test.ts` | "TEST-48 (a)" to "(f)" | Pass (6 tests) |
| AC-49 | TEST-49 | `client/tests/CheckoutDialog.test.tsx` | "TEST-49 (a)" to "(e)" | Pass (6 tests) |

Every test file is at the path planned in contract F-03 section 8.2. Extra UI tests outside the STS also pass: the dialog's `INVALID_STATE`, Cancel/Escape and unit-list error cases (`client/tests/CheckoutDialog.test.tsx`), and the Borrower request detail after checkout (`client/tests/my-requests.test.tsx`, contract F-03 4.4).

### 4.4 System checks for Sprint 1 (#13 skeleton, #20 E2E)

| Test | What it checks | Requirements | Level | Issue |
| --- | --- | --- | --- | --- |
| TEST-27 | A request created before a server restart is still present after it | NFR-06 | Integration | #13 |
| TEST-28 | The server starts from a clean clone with only `.env.example` values filled in; no setting is hard-coded and no real secret is in the repository | NFR-07 | Review + build | #13 |
| TEST-29 | An unknown route and a validation error both return the JSON error shape with a code and message and no stack trace | NFR-08 | API | #13 |
| TEST-30 | E2E journey: Borrower signs in, requests an item, sees it `PENDING`, signs out; Custodian signs in and checks out a unit; Borrower sees `CHECKED_OUT` | AC-01, AC-09, AC-19, AC-26 | E2E | #20 |
| TEST-31 | E2E rejection: a duplicate open request is refused in the UI with the rule's message | AC-11 | E2E | #20 |
| TEST-32 | E2E forbidden: a Borrower cannot reach a Custodian operation, and the API rejects it when called directly | AC-06 | E2E | #20 |
| TEST-53 | E2E narrow screens (SR-04, regression for #38): with 8 pending requests, at 640 and 760 px the page has no sideways scroll, and the first and last **Check out** buttons are fully visible and open the checkout dialog with a mouse click; at 600 px **Sign out** is fully visible | SR-04 (keeps FR-16 and FR-02 usable below 768 px) | E2E | #20 |

TEST-53 takes the next free number above the highest AC or TEST on `staging` (52), as section 1 requires; it was claimed in PR #40.

#### 4.4.1 E2E results (#20)

Tested commit `16fdb7f` on 2026-11-07. `npm run test:e2e` at the repository root (Playwright 1.64.1, Chromium) builds `client/` and `server/`, starts the server with `NODE_ENV=production` on port 3100 so it serves the built UI (DD-01), and points it at `kithub_test` only. The global setup applies migrations and empties every table; each test empties the tables again and creates its own users, catalog and units with the server test factories, never the demo seed (SDS 4.8). Result: 4 passed, 0 failed, 0 skipped, 0 flaky, in each of 3 runs in a row. On the same commit `npm run typecheck:e2e` (`tsc` over `e2e/`, `playwright.config.ts` and the server test helpers they import) reported no errors, `npm test` in `server/` gave 160 passed (26 files) and in `client/` 39 passed (5 files), 0 failed, 0 skipped. TEST-53 fails against the client from before the #38 fix (`91157da`), so it catches that defect (checked on `16fdb7f` with `client/src` from `91157da`: 99 px of page-level sideways scroll at 640 px).

| Test | AC | Test file | Test name | Backend check | Result on `16fdb7f` |
| --- | --- | --- | --- | --- | --- |
| TEST-30 | AC-01, AC-09, AC-19, AC-26 | `e2e/journey.spec.ts` | "TEST-30: Borrower requests, Custodian checks out, Borrower sees Checked out" | After the UI journey, the database holds one `ACTIVE` loan for the request, unit `KH-ARD-0001` is `ON_LOAN`, the request is `CHECKED_OUT`, and the due date is the checkout time + 14 days; the Custodian's success message and the Borrower's detail page show the stored times | Pass (1 test, 3 of 3 runs) |
| TEST-31 | AC-11 | `e2e/rejection.spec.ts` | "TEST-31: a second request for an item type with an open request is refused with the BR-04 message" | The alert reads "You already have an open request for Arduino Uno R3 (Request #n)."; the database still holds exactly one open request for that item type and no other request | Pass (1 test, 3 of 3 runs) |
| TEST-32 | AC-06 | `e2e/forbidden.spec.ts` | "TEST-32: a Borrower sees the Forbidden page at /pending and the API refuses checkout with 403" | From the same signed-in browser context, `POST /api/requests/:id/checkout` and `GET /api/item-types/:id/units` return `403 FORBIDDEN` with only the `error` object; loans, history entries, request and unit states are unchanged | Pass (1 test, 3 of 3 runs) |
| TEST-53 | None (SR-04) | `e2e/narrow-screens.spec.ts` | "TEST-53: Check out is reachable at 640 and 760 px and Sign out is visible at 600 px" | No loan is created by opening and cancelling the dialogs | Pass (1 test, 3 of 3 runs) |

Evidence screenshots for Deliverable 1 Part F, saved by run 1 on `16fdb7f` with `E2E_EVIDENCE_DIR` (README section 6). Each is a full-page screenshot of the screen at that step of the test: no cookie, token or password is visible, and the sign-in fields are empty.

| Part F item | Test | Screenshot |
| --- | --- | --- |
| Sign-in (name and role badge) | TEST-30 | [Catalog as Borrower One](sprints/sprint-1/img/e2e/test-30-1-catalog-as-borrower-one.png) |
| Normal journey | TEST-30 | [My requests shows Pending](sprints/sprint-1/img/e2e/test-30-2-my-requests-shows-pending.png), [checkout dialog](sprints/sprint-1/img/e2e/test-30-4-checkout-dialog.png), [checkout success](sprints/sprint-1/img/e2e/test-30-5-checkout-success.png) |
| Sign-out | TEST-30 | [Signed out](sprints/sprint-1/img/e2e/test-30-3-signed-out.png) |
| Retrieval of the saved result | TEST-30 | [Borrower sees Checked out, the unit and the due date](sprints/sprint-1/img/e2e/test-30-6-borrower-sees-checked-out.png) |
| Business-rule rejection | TEST-31 | [Duplicate request refused](sprints/sprint-1/img/e2e/test-31-duplicate-request-refused.png) |
| Forbidden role operation | TEST-32 | [Forbidden page](sprints/sprint-1/img/e2e/test-32-forbidden-page.png); the API `403` is asserted in the test, not shown on screen |
| Narrow screens (SR-04) | TEST-53 | [640 px dialog](sprints/sprint-1/img/e2e/test-53-640-px-checkout-dialog.png), [760 px dialog](sprints/sprint-1/img/e2e/test-53-760-px-checkout-dialog.png), [600 px navigation bar](sprints/sprint-1/img/e2e/test-53-600-px-navigation-bar.png) |

### 4.5 Sprint 1 results on the release candidate (#21)

This section is the result for the Sprint 1 release. Sections 4.3.1 and 4.4.1 keep the results from when each feature was merged.

**Tested commit:** `b864ecd2b6c744f8ef39e5d4773d6086c27afaf8` on `staging` (after PR #40), 2026-11-07. Every Sprint 1 Issue (#11 to #20, #22, #34, #36, #38) is merged at this commit.

**Environment:** Windows 11, Node.js 22.19.0, npm 11.11.0, PostgreSQL 16 in Docker, Chromium from Playwright 1.64.1. The README names Node.js 24, the version of the Lab 5 Docker image; this run used 22.19.0.

**Commands**, after `npm ci` in the repository root, `server/` and `client/`:

| Command | Result |
| --- | --- |
| `npm run build` in `client/` (`tsc --noEmit && vite build`) | Exit 0 |
| `npm run typecheck` and `npm run build` in `server/` | Exit 0, no errors |
| `npm run typecheck:e2e` | Exit 0, no errors |
| `npm test -- --reporter=default --reporter=json --outputFile.json=<file>` in `server/` (against `kithub_test`) | 26 files; 160 passed, 0 failed, 0 skipped |
| `npm test -- --reporter=default --reporter=json --outputFile.json=<file>` in `client/` | 5 files; 39 passed, 0 failed, 0 skipped |
| `npx playwright test --reporter=list,json` (Chromium, against `kithub_test`) | 4 passed, 0 failed, 0 skipped, 0 flaky |

These are `npm test` and `npm run test:e2e` with a JSON report added; the reporters do not change which tests run. The counts and the table below come from those reports. No test is disabled, skipped or marked as todo.

**Automated results for every Sprint 1 AC.** Test levels are those of sections 4.1 to 4.3. Counts are the test cases in the file that carry the TEST ID. In the Tests column, the part before `;` is the planned test from the Test column of sections 4.1 to 4.3. The part after `;` lists further tests that also cover the AC: the E2E checks from section 4.4, and for AC-06 the F-03 cases TEST-41 (b) (section 4.3 and contract F-01 section 8.1). A letter such as TEST-41 (b) or TEST-51 (a) names the cases of that test that serve this AC, as contract F-03 section 8.2 assigns them.

| AC | Tests | Test file | Test names | Result on `b864ecd` |
| --- | --- | --- | --- | --- |
| AC-01 | TEST-01; TEST-30 | `server/tests/api/auth.test.ts`; `e2e/journey.spec.ts` | "TEST-01: borrower1 signs in", "TEST-01: custodian1 signs in", "TEST-01: Borrower1 signs in"; "TEST-30" | Pass (3 + 1) |
| AC-02 | TEST-02 | `server/tests/api/auth.test.ts` | "TEST-02: unknown username and wrong password give the same 401 and no session", "… empty password …", "… unknown field …" | Pass (3) |
| AC-03 | TEST-03 | `server/tests/api/auth.test.ts` | "TEST-03 (a): logout without Content-Type is 415 …", "TEST-03 (b, c): logout deletes the session, the old cookie is rejected …" | Pass (2) |
| AC-04 | TEST-04 | `server/tests/api/auth.test.ts` | "TEST-04 (a): a new session expires 8 hours after sign-in", "TEST-04 (b): a session whose expiry has passed is rejected …" | Pass (2) |
| AC-05 | TEST-05 | `server/tests/api/auth.test.ts` | "TEST-05: /api/auth/me with no cookie is 401 …", "… with an unknown token …", "TEST-05: health and sign-in stay reachable without a cookie" | Pass (3) |
| AC-06 | TEST-06; TEST-41 (b); TEST-32 | `server/tests/api/auth.test.ts`; `server/tests/api/checkout-access.test.ts`; `e2e/forbidden.spec.ts` | "TEST-06: a Borrower gets 403 and nothing is written; a Custodian passes"; "TEST-41 (b)" (unit list, checkout); "TEST-32" | Pass (1 + 2 + 1) |
| AC-07 | TEST-07 | `server/tests/unit/password.test.ts` | "TEST-07 (a): cost 12 hashes differ from the plain text and from each other", "TEST-07 (b): the default cost is 12 …" | Pass (2) |
| AC-08 | TEST-08 | `server/tests/api/catalog.test.ts` | "TEST-08: both roles get categories and item types … with AVAILABLE counts and no unit data", "TEST-08: any query parameter is rejected …" | Pass (2) |
| AC-09 | TEST-09; TEST-30 | `server/tests/api/requests-create.test.ts`; `e2e/journey.spec.ts` | "TEST-09: 201 PENDING, owned by the signed-in Borrower, units unchanged"; "TEST-30" | Pass (1 + 1) |
| AC-10 | TEST-10 | `server/tests/api/requests-create.test.ts`, `server/tests/unit/request-rules.test.ts` | "TEST-10: 409 ITEM_TYPE_UNAVAILABLE and nothing stored", "TEST-10 (unit)" | Pass (2) |
| AC-11 | TEST-11; TEST-31 | `server/tests/api/requests-create.test.ts`, `server/tests/unit/request-rules.test.ts`; `e2e/rejection.spec.ts` | "TEST-11: an existing PENDING request …", "… APPROVED request …", "TEST-11 (unit)"; "TEST-31" | Pass (3 + 1). TEST-11b (#68, PR #69) was added after this commit; its result is in section 4.6 |
| AC-12 | TEST-12 | `server/tests/api/requests-create.test.ts` | "TEST-12: a body with borrowerId is 400 …", "… with role …" | Pass (2) |
| AC-13 | TEST-13 | `server/tests/api/requests-read.test.ts` | "TEST-13: the list has only their requests, and each detail matches its list entry" | Pass (1) |
| AC-14 | TEST-14 | `server/tests/api/requests-access.test.ts` | "TEST-14: 404 with only the error object and none of the request's fields" | Pass (1) |
| AC-15 | TEST-15 | `server/tests/api/requests-access.test.ts` | "TEST-15: 403 FORBIDDEN and nothing stored" | Pass (1) |
| AC-16 | TEST-16 | `server/tests/api/requests-history.test.ts` | "TEST-16: exactly one CREATED entry with the Borrower as actor …" | Pass (1) |
| AC-17 | TEST-17 | `client/tests/catalog.test.tsx`, `client/tests/my-requests.test.tsx` | "TEST-17: shows Loading… …", "… empty …", "… an error shows the API message, and Try again …" (catalog and My requests) | Pass (6) |
| AC-18 | TEST-18 | `server/tests/api/pending-requests.test.ts` | "TEST-18: lists every Borrower's PENDING requests oldest first …" | Pass (1) |
| AC-19 | TEST-19, TEST-50, TEST-51 (a); TEST-30 | `server/tests/api/checkout.test.ts`, `server/tests/unit/due-date.test.ts`, `server/tests/unit/transitions.test.ts`; `e2e/journey.spec.ts` | "TEST-19" (14-day and 3-day due dates); "TEST-50 (a)" to "(e)"; "TEST-51 (a)"; "TEST-30" | Pass (2 + 8 + 3 + 1) |
| AC-20 | TEST-20, TEST-51 (b) | `server/tests/api/checkout.test.ts`, `server/tests/unit/transitions.test.ts` | "TEST-20 (a)", "(b)", "(c)"; "TEST-51 (b)" | Pass (3 + 6) |
| AC-21 | TEST-21 | `server/tests/api/checkout.test.ts` | "TEST-21 (a)", "TEST-21 (b)" | Pass (2) |
| AC-22 | TEST-22, TEST-52 | `server/tests/api/checkout-concurrency.test.ts`, `server/tests/unit/checkout-errors.test.ts` | "TEST-22 (a)" (5 rounds), "TEST-22 (b)"; "TEST-52 (a)" to "(c)" | Pass (2 + 3) |
| AC-23 | TEST-23 | `server/tests/api/checkout-history.test.ts` | "TEST-23: exactly three entries …" | Pass (1) |
| AC-24 | TEST-24 | `server/tests/api/checkout-history.test.ts` | "TEST-24 (a)", "(b)", "TEST-24: patch …", "TEST-24: delete …" | Pass (4) |
| AC-25 | TEST-25 | `client/tests/PendingRequestsPage.test.tsx` | "TEST-25 (a)" to "(d)", "TEST-25: rows keep the API order" | Pass (5) |
| AC-26 | TEST-26; TEST-30 | `server/tests/api/checkout.test.ts`; `e2e/journey.spec.ts` | "TEST-26: Borrower sees CHECKED_OUT …"; "TEST-30" | Pass (1 + 1) |
| AC-33 | TEST-33 | `server/tests/api/requests-access.test.ts` | "TEST-33: no cookie gives 401 on every endpoint", "TEST-33: a signed-out session gives 401 on every endpoint" | Pass (2) |
| AC-34 | TEST-34 | `server/tests/api/requests-create.test.ts` | Revised by F-04 (F04-D9, contract F-04 8.4) on `f67788e`: "TEST-34: no lines …", "empty lines", "the same item type twice", "quantity 0", "string itemTypeId", "itemTypeId 0", "no loanDays", "extra borrowerId", "unknown field in a line" | Pass (9) on `7ba81fb` |
| AC-35 | TEST-35 | `server/tests/api/requests-create.test.ts` | "TEST-35: 404 NOT_FOUND naming lines[0].itemTypeId" | Pass (1) |
| AC-36 | TEST-36 | `server/tests/api/requests-create.test.ts` | "TEST-36: other item types, closed requests and other Borrowers do not block; the same item type does" | Pass (1) |
| AC-37 | TEST-37 | `server/tests/api/requests-concurrency.test.ts` | "TEST-37: two parallel creates store one request, 20 runs" | Pass (1) |
| AC-38 | TEST-38 | `server/tests/api/requests-create.test.ts`, `server/tests/unit/request-rules.test.ts` | "TEST-38: open request and 0 available gives 409 DUPLICATE_OPEN_REQUEST …", "TEST-38 (unit)" | Pass (2) |
| AC-39 | TEST-39 | `server/tests/api/requests-read.test.ts` | "TEST-39: Borrower lists are newest first …", "… does not exist is 404 …", and three `400` cases | Pass (5) |
| AC-40 | TEST-40 | `client/tests/catalog.test.tsx` | Revised by F-04 (F04-D5, F04-D9) on `f67788e`: "TEST-40: a 0-available item type has a disabled button …", "… Request opens the new request form with the item type and sends no request", "… a Custodian sees the catalog without Request buttons"; the double press, submitted message and `409` alert moved to TEST-71 | Pass (3) on `7ba81fb` |
| AC-41 | TEST-41 (a) | `server/tests/api/checkout-access.test.ts` | "TEST-41 (a)": no cookie and signed-out cookie, 3 endpoints each | Pass (6) |
| AC-42 | TEST-42 | `server/tests/api/checkout.test.ts` | "TEST-42 (a)", "TEST-42 (b)" | Pass (2) |
| AC-43 | TEST-43, TEST-51 (b) | `server/tests/api/checkout.test.ts`, `server/tests/unit/transitions.test.ts` | "TEST-43: checking out a CHECKED_OUT request again …"; "TEST-51 (b)" | Pass (1 + 6) |
| AC-44 | TEST-44 | `server/tests/api/checkout.test.ts` | "TEST-44 (a)" to "(h)" | Pass (9) |
| AC-45 | TEST-45 | `server/tests/api/checkout.test.ts` | "TEST-45 (a)", "TEST-45 (b)" | Pass (2) |
| AC-46 | TEST-46 | `server/tests/api/checkout.test.ts` | "TEST-46 (a)", "TEST-46 (b)" | Pass (2) |
| AC-47 | TEST-47 | `server/tests/api/checkout-concurrency.test.ts` | "TEST-47: two simultaneous checkouts of one request …" (5 rounds) | Pass (1) |
| AC-48 | TEST-48 | `server/tests/api/units.test.ts` | "TEST-48 (a)" to "(f)" | Pass (6) |
| AC-49 | TEST-49 | `client/tests/CheckoutDialog.test.tsx` | "TEST-49 (a)" to "(e)" | Pass (6) |

All 43 Sprint 1 AC pass. TEST-51 (a) and (b) are listed under every AC they serve, so the counts in a column do not add up to the suite totals.

**System checks without an AC of their own:**

| Test | Requirement | Test file | Result on `b864ecd` |
| --- | --- | --- | --- |
| TEST-27 | NFR-06 | `server/tests/api/persistence.test.ts` | Pass (1). NFR-06 stays Planned until the Lab 5 redeploy check (`docs/traceability.md`); that check passed on 13 Nov 2026 and NFR-06 is Verified since #122 |
| TEST-28 | NFR-07 | `server/tests/unit/config.test.ts` | Pass (5) |
| TEST-29 | NFR-08 | `server/tests/api/errors.test.ts` | Pass (5) |
| TEST-53 | SR-04 | `e2e/narrow-screens.spec.ts` | Pass (1) |

Another 50 server and client tests carry no TEST ID: health and readiness, the migration's constraints, the seed, the error handler and validation middleware, the test-database guard, the F-01 sign-in screens, and extra cases for the checkout dialog and the request detail. All of them pass. The manual checks MT-01 to MT-17 in `docs/sprints/sprint-1/manual-test-guide.md` are manual and are not counted here.

### 4.6 Lab 6 Part D: UAT finding #68 and its correction (#66, PR #69)

LECTRA (TH-051) found no defect in the Sprint 1 release (`55d3f55`), so the team followed the instructor's "no UAT defects" procedure (#66): exercise commit `a964d8e` (PR #67, merged into `staging` as `f5aa46e`) stopped `requests.service.ts` from passing the open-request check to `requestRuleViolation`. LECTRA tested `f5aa46e` independently and reported #68 (UAT-02 step 3, Major): `borrower2` requested HC-SR04 ultrasonic sensor twice while the first request was Pending, and the second request was stored (`201`, "Request #3 submitted.").

PR #69 adds TEST-11b (AC-11, F-02 contract v1.3 section 8.2), which follows the report through the API, and restores the original line exactly, a clean revert of `a964d8e`. `git diff 55d3f55 -- server/src client/src` is empty after the fix. All runs on Windows 11 against `kithub_test` (PostgreSQL 16 in Docker).

| Commit | Command | Result |
| --- | --- | --- |
| RED `6fbcb53` (test only) | `npm test -- tests/api/requests-create.test.ts tests/api/requests-concurrency.test.ts` in `server/` | 2 files failed; 6 failed, 13 passed (19). TEST-11 (PENDING, APPROVED), TEST-11b and TEST-36 get `201` instead of `409`; TEST-38 gets `ITEM_TYPE_UNAVAILABLE` instead of `DUPLICATE_OPEN_REQUEST`; TEST-37 gets `[201, 201]` instead of `[201, 409]` |
| RED `6fbcb53` | `npm run test:e2e` | 1 failed, 3 passed. TEST-31 fails because the BR-04 alert is not shown, the UI path LECTRA used |
| GREEN `d9fab1e` | Same server command | 2 files passed; 19 passed (19) |
| GREEN `d9fab1e` | `npm run typecheck` and `npm test` in `server/` | No errors; 26 files, 161 passed, 0 failed, 0 skipped (160 + TEST-11b) |
| GREEN `d9fab1e` | `npm test` in `client/` | 5 files, 40 passed, 0 failed, 0 skipped |
| GREEN `d9fab1e` | `npm run test:e2e` | 4 passed, 0 failed, 0 skipped (TEST-30, TEST-31, TEST-32, TEST-53) |

| AC | Test | Test file | Test name | Result on `d9fab1e` |
| --- | --- | --- | --- | --- |
| AC-11 | TEST-11b | `server/tests/api/requests-create.test.ts` | "TEST-11b (UAT finding #68): a second request for the same item type through the API is 409 and stores nothing" | Pass (1) |

Evidence EV-D-01 (RED), EV-D-02 (GREEN) and EV-D-03 (regression) are in the Lab 6 report. The deployed release and LECTRA's retest of UAT-02 are recorded in #68.

### 4.7 Lab 7: change request #71 (due date on a business day at 17:00)

Status on 2026-11-25: specified in F-03 contract v1.3, SRS v1.4 (D-21) and SDS v1.9 (PR #72); implemented in PR #88, released in PR #89. Impact analysis: `docs/labs/lab-07/change-71.md`. Raw output: `docs/labs/lab-07/evidence/` (`regression-summary.md` lists every file).

| Run | Commit | Command | Result |
| --- | --- | --- | --- |
| RED, server (three changed files) | `e08dbb2` (tests only, on `staging` `5508f49`) | `npx vitest run tests/unit/due-date.test.ts tests/api/checkout.test.ts tests/api/due-date-preview.test.ts` | 22 failed, 27 passed, 0 skipped; every failure an assertion |
| RED, client | `e08dbb2` | `npx vitest run` | 2 failed (TEST-58 (f), (g)), 40 passed, 0 skipped |
| GREEN, server | `b1898d5` | `npm run typecheck && npx vitest run` | typecheck OK; 185 passed, 0 failed, 0 skipped |
| GREEN, client | `b1898d5` | `npx tsc --noEmit -p . && npx vitest run` | typecheck OK; 42 passed, 0 failed, 0 skipped |
| GREEN, end-to-end | `b1898d5` | `npm run test:e2e` | 4 passed (TEST-30 to TEST-32, TEST-53) |

| AC | Tests | Status |
| --- | --- | --- |
| AC-19 (revised) | TEST-19, TEST-50 (revised), TEST-51 | **Verified**: pass on `b1898d5` |
| AC-49 (revised example) | TEST-49 (e) | **Verified**: pass on `b1898d5` |
| AC-54 | TEST-54 | **Verified**: failed on `e08dbb2`, pass on `b1898d5` |
| AC-55 | TEST-55 | **Verified**: failed on `e08dbb2`, pass on `b1898d5` |
| AC-56 | TEST-56 | **Verified**: failed on `e08dbb2`, pass on `b1898d5` |
| AC-57 | TEST-57 | **Verified**: failed on `e08dbb2`, pass on `b1898d5` |
| AC-58 | TEST-58 (a) to (g) | **Verified**: failed on `e08dbb2`, pass on `b1898d5` |
| AC-59 | TEST-59 (integration) | **Verified**: pass on `e08dbb2` and `b1898d5` (stored values were never recalculated); manual part done on `kithub-00010-slp`: Request #5 still has `dueAt` `2026-12-08T15:07:38.200Z` (8 Dec 2026, 22:07 ICT, old rule), unchanged (`docs/labs/lab-07/evidence/postdeploy/api-responses.txt` item 5) |
| AC-60 | TEST-60 | **Verified**: pass on `e08dbb2` and `b1898d5` (display of the stored value) |

Post-deploy checks on 2026-11-25 about 21:20 ICT, release PR #89, `main` `6ada56d`, Deploy demo run 45630366597, revision `kithub-00010-slp` (100% traffic), image digest `sha256:825e7962fff33d6f6c71f3ef6b6880dcd659e6a549fb03dc4f706fe2b5f57803`; evidence in `docs/labs/lab-07/evidence/postdeploy/`: (1) the checkout dialog for Request #7 (Arduino Uno R3, 14 days) showed "Due if checked out now: Thu 10 Dec 2026, 17:00", written down beforehand for a checkout on Wed 25 Nov after 16:00 ICT, and the checkout stored `2026-12-10T10:00:00.000Z`; (2) Request #5 still has `dueAt` `2026-12-08T15:07:38.200Z` and its detail page shows "Due 8 Dec 2026, 22:07" (old rule; TEST-59 manual part, screenshot 05 with the address bar); (3) a Borrower gets `403` and no session gets `401` on the preview; (4) the journey Borrower requests → Custodian checks out → Borrower sees Checked out with "Due 10 Dec 2026, 17:00" works on the deployed revision. All AC above are therefore **Verified**.

## 5. Sprint 2 acceptance criteria and planned tests

Copied from the Sprint 2 engineering contracts, merged into `staging` before any Sprint 2 feature code. AC-n is verified by TEST-n (section 1). Blocks: F-04 62 to 71, F-05 72 to 79, F-06 80 to 89, F-07 90 to 101, F-08 102 to 109, F-09 110 to 121; Lab 7 change #71 uses 54 to 60 (4.7). Every status is **Planned** until the feature's implementation PR records its RED and GREEN runs and the tested commit here. A contract revised after this copy wins; its revision row names the change.

**Sprint 2 release (#122).** Every AC in this section is **Verified** on `v0.2.0` (`main` `61c521a`, PR #105): CI run 45837871037 on the release head `a015026`, whose tree equals `61c521a`, passed every test (server 375, client 105, E2E 5, 0 failed, 0 skipped); Deploy demo run 45838961525 deployed it as revision `kithub-00012-5zh`; and the 18 post-deploy checks on that revision passed (PR #105 comment of 26 Nov 2026: F-04 to F-09 on the demo accounts, `403` on Custodian routes for a Borrower).

### 5.1 F-04 Multi-line requests and item type detail (contract `docs/sprints/sprint-2/F-04-multi-line-requests.md` v1.0, #74, PR #84)

| AC | Expected outcome | Requirements | Tests | Status |
| --- | --- | --- | --- | --- |
| AC-62 | A signed-in user who opens an item type receives its name, description, kit flag, category, maximum loan length, maximum quantity per request and available unit count, with no unit IDs or asset tags; an item type that does not exist gives `404 NOT_FOUND`, a non-integer ID `400 VALIDATION_FAILED`, and a call without a session `401 UNAUTHENTICATED` | FR-05, NFR-01 | TEST-62 | **Verified**: failed on `f67788e`, pass on `7ba81fb` and on `v0.2.0` (`61c521a`) |
| AC-63 | The item type detail page shows the description, both limits and the available count, with a loading, a not-found and an error state; a Borrower's Request button is disabled when none is available and otherwise opens the request form with that item type; a Custodian sees no Request button; the catalog links each item type to its detail | FR-05, NFR-12 | TEST-63 | **Verified**: failed on `f67788e`, pass on `7ba81fb` and on `v0.2.0` (`61c521a`) |
| AC-64 | A Borrower creates a request with several lines (item type and quantity) and one loan length: it is stored `PENDING` with the Borrower as owner, one line per entry with its quantity, the loan length, and exactly one `CREATED` history entry with the Borrower and the creation time | FR-10, BR-05, BR-16 | TEST-64 | **Verified**: failed on `f67788e`, pass on `7ba81fb` and on `v0.2.0` (`61c521a`) |
| AC-65 | A create body with no lines, more than 10 lines, the same item type twice, a quantity that is not an integer from 1 to 10, a missing or out-of-range `loanDays`, or an unknown field such as `unitId`, `assetTag` or `borrowerId` is rejected with `400 VALIDATION_FAILED` naming each problem, and nothing is stored | FR-10, BR-05, BR-06 | TEST-65 | **Verified**: failed on `f67788e`, pass on `7ba81fb` and on `v0.2.0` (`61c521a`) |
| AC-66 | A line whose quantity is above its item type's maximum quantity per request is rejected with `409 QUANTITY_LIMIT` naming the line and the maximum, and nothing is stored; a quantity equal to the maximum is accepted | BR-07 | TEST-66 | **Verified**: failed on `f67788e`, pass on `7ba81fb` and on `v0.2.0` (`61c521a`) |
| AC-67 | A loan length above the smallest maximum loan length among the request's item types is rejected with `409 LOAN_LENGTH_LIMIT` naming the item type that sets the limit, and nothing is stored; a loan length equal to that maximum is accepted | BR-08 | TEST-67 | **Verified**: failed on `f67788e`, pass on `7ba81fb` and on `v0.2.0` (`61c521a`) |
| AC-68 | A request in which any line asks for more units than its item type has available is rejected with `409 ITEM_TYPE_UNAVAILABLE` naming that line, and nothing is stored, including the lines that had enough units | BR-01 | TEST-68 | **Verified**: failed on `f67788e`, pass on `7ba81fb` and on `v0.2.0` (`61c521a`) |
| AC-69 | A request in which any line's item type is already on one of the Borrower's own open requests is rejected with `409 DUPLICATE_OPEN_REQUEST` naming the open request; when several rules fail, the code follows the order BR-04, BR-07, BR-08, BR-01; two simultaneous creates by one Borrower that share an item type store exactly one request | BR-04, BR-07, BR-08, BR-01 | TEST-69 | **Verified**: failed on `f67788e`, pass on `7ba81fb` and on `v0.2.0` (`61c521a`) |
| AC-70 | A Custodian who creates a request gets `403 FORBIDDEN`; a create and an item type read without a session get `401 UNAUTHENTICATED`; each body has only the `error` object and nothing is stored | BR-17, NFR-01, NFR-02 | TEST-70 | **Verified**: failed on `f67788e`, pass on `7ba81fb` and on `v0.2.0` (`61c521a`) |
| AC-71 | The new request form lets a Borrower add and remove lines (at most 10, each item type once), choose quantities up to each maximum and one loan length up to the smallest maximum, names the item type that sets that maximum and suggests a separate request for an item type that allows longer; Submit sends one call and opens the new request; a `409` is shown as an alert with the API message; a request for one item type takes 2 clicks from the catalog | FR-10, NFR-10, NFR-12 | TEST-71 | **Verified**: failed on `f67788e`, pass on `7ba81fb` and on `v0.2.0` (`61c521a`) |

### 5.2 F-05 Edit and cancel requests (contract `docs/sprints/sprint-2/F-05-edit-cancel.md` v1.0, #75, PR #85)

| AC | Expected outcome | Requirements | Tests | Status |
| --- | --- | --- | --- | --- |
| AC-72 | A Borrower edits their own `PENDING` request: its lines, quantities and loan length become the new ones, the line of each item type that stays keeps its ID, the request stays `PENDING`, and exactly one `EDITED` history entry with the Borrower, the time and the before and after lines and loan length is written | FR-11, BR-10, BR-16 | TEST-72 | **Verified**: failed on `711750f`, pass on `7bc8b5e` and on `v0.2.0` (`61c521a`) |
| AC-73 | An edit is checked against the same rules as a new request: a body that fails the F-04 schema gives `400 VALIDATION_FAILED`, and a quantity, loan length, availability or open-request problem gives the F-04 `409` code in the F-04 order; the request being edited does not count as an open request for BR-04, the Borrower's other open requests do; after a rejection the request, its lines and the history are unchanged | BR-10, BR-01, BR-04, BR-06, BR-07, BR-08 | TEST-73 | **Verified**: failed on `711750f`, pass on `7bc8b5e` and on `v0.2.0` (`61c521a`) |
| AC-74 | Editing a request that is not `PENDING` gives `409 INVALID_STATE` naming the state; editing a request that does not exist or belongs to another Borrower gives `404 NOT_FOUND` with only the `error` object; an edit that changes nothing returns `200` and writes nothing | BR-10, BR-05, BR-16 | TEST-74 | **Verified**: failed on `711750f`, pass on `7bc8b5e` and on `v0.2.0` (`61c521a`) |
| AC-75 | A Borrower cancels their own `PENDING` request and their own `APPROVED` request: each becomes `CANCELLED`, exactly one history entry from the old state to `CANCELLED` with the Borrower is written, no unit changes, and the Borrower can then request the same item type again | FR-12, BR-10, BR-04, BR-16 | TEST-75 | **Verified**: failed on `711750f`, pass on `7bc8b5e` and on `v0.2.0` (`61c521a`) |
| AC-76 | Cancelling a request that is `REJECTED`, `CANCELLED`, `CHECKED_OUT` or `RETURNED` gives `409 INVALID_STATE` naming the state; a cancel body with any field gives `400`; another Borrower's request gives `404`; nothing changes | FR-12, BR-10, BR-05 | TEST-76 | **Verified**: failed on `711750f`, pass on `7bc8b5e` and on `v0.2.0` (`61c521a`) |
| AC-77 | A Custodian who edits or cancels a request gets `403 FORBIDDEN`; both calls without a session get `401 UNAUTHENTICATED`; each body has only the `error` object and nothing changes | BR-17, NFR-01, NFR-02 | TEST-77 | **Verified**: failed on `711750f`, pass on `7bc8b5e` and on `v0.2.0` (`61c521a`) |
| AC-78 | Simultaneous calls on one request end in a consistent state: two cancels give one success and one `409`; an edit and a cancel either both succeed (edit first) or the edit gets `409` (cancel first); an edit and an approval either both succeed (edit first) or the edit gets `409` (approval first); a cancel and a rejection give one success and one `409`; history holds one entry per successful call | NFR-05, BR-10, BR-16 | TEST-78 | **Verified**: failed on `711750f`, pass on `7bc8b5e` and on `v0.2.0` (`61c521a`) |
| AC-79 | On their own request's detail a Borrower sees Edit and Cancel on `PENDING`, only Cancel on `APPROVED` and neither otherwise; the edit page starts with the request's lines and loan length, enables Save only after a change, and returns to the detail with "Request #n updated."; Cancel asks for confirmation, sends one call and shows "Request #n cancelled."; a `409` is shown as an alert with the API message; a Custodian sees neither button | FR-11, FR-12, NFR-12 | TEST-79 | **Verified**: failed on `711750f`, pass on `7bc8b5e` and on `v0.2.0` (`61c521a`) |

### 5.3 F-06 Approve and reject requests; all-requests view (contract `docs/sprints/sprint-2/F-06-approve-reject.md` v1.1, #76, PR #81)

| AC | Expected outcome | Requirements | Tests | Status |
| --- | --- | --- | --- | --- |
| AC-80 | A Custodian who lists requests without a filter receives every request of every Borrower in every state, oldest first; with `status=<state>` only that state; each item carries `loanDays`, `decidedAt`, `decidedBy` and `rejectionReason`. A Borrower's list still holds only their own requests, without `decidedBy` | FR-30, BR-05 | TEST-80 | **Verified**: failed on `cb800c9`, pass on `be5e11c` and on `v0.2.0` (`61c521a`) |
| AC-81 | A Custodian who opens any request receives its lines, Borrower, decision fields and its history entries oldest first, each with time, actor, action and states; a Borrower opening their own request receives `decidedAt` and `rejectionReason`, but no `decidedBy` and no history | FR-30, NFR-09 | TEST-81 | **Verified**: failed on `cb800c9`, pass on `be5e11c` and on `v0.2.0` (`61c521a`) |
| AC-82 | A Custodian approves a `PENDING` request: it becomes `APPROVED` with `decidedBy` the Custodian and `decidedAt` the decision time, exactly one history entry `PENDING` → `APPROVED` is written with the same time, and no unit, line or loan changes | FR-13, BR-09, BR-16 | TEST-82 | **Verified**: failed on `cb800c9`, pass on `be5e11c` and on `v0.2.0` (`61c521a`) |
| AC-83 | A Custodian rejects a `PENDING` request with a reason: it becomes `REJECTED` with the trimmed reason, `decidedBy` and `decidedAt`; one history entry `PENDING` → `REJECTED` has the reason in `details`; the owning Borrower sees the state, the decision time and the reason, but not the Custodian | FR-14, BR-09, BR-16 | TEST-83 | **Verified**: failed on `cb800c9`, pass on `be5e11c` and on `v0.2.0` (`61c521a`) |
| AC-84 | A reject with no reason, a blank reason, a reason over 500 characters after trimming, or an unknown field, and an approve with any field, is rejected with `400 VALIDATION_FAILED` naming the field, and nothing changes | FR-13, FR-14, BR-09 | TEST-84 | **Verified**: failed on `cb800c9`, pass on `be5e11c` and on `v0.2.0` (`61c521a`) |
| AC-85 | Approving or rejecting a request that is not `PENDING` (`APPROVED`, `REJECTED`, `CHECKED_OUT`) is rejected with `409 INVALID_STATE` naming the current state, and nothing changes; a request ID that does not exist gives `404 NOT_FOUND` | FR-13, FR-14 | TEST-85 | **Verified**: failed on `cb800c9`, pass on `be5e11c` and on `v0.2.0` (`61c521a`) |
| AC-86 | Two simultaneous decisions on the same `PENDING` request (approve with approve, approve with reject) produce exactly one success and one `409 INVALID_STATE`, and exactly one decision history entry | FR-13, FR-14, NFR-05 | TEST-86 | **Verified**: failed on `cb800c9`, pass on `be5e11c` and on `v0.2.0` (`61c521a`) |
| AC-87 | Approve and reject called by a Borrower give `403 FORBIDDEN`, and without a session `401 UNAUTHENTICATED`; the body has only the `error` object and nothing changes | NFR-01, NFR-02, BR-17 | TEST-87 | **Verified**: failed on `cb800c9`, pass on `be5e11c` and on `v0.2.0` (`61c521a`) |
| AC-88 | The All requests page lists requests with Borrower, items, state and creation time, filters by state, and shows a loading, an empty and an error state; a Borrower who opens `/requests` still sees their own My requests page, with no state filter and no other Borrower's request | FR-30, NFR-12, BR-05 | TEST-88 | **Verified**: failed on `cb800c9`, pass on `be5e11c` and on `v0.2.0` (`61c521a`) |
| AC-89 | On a `PENDING` request a Custodian can approve after confirming, or reject with a reason (confirm disabled while the reason is blank); the detail then shows the new state and the decision; a Borrower's detail of a rejected request shows "Rejected" and the reason, and never shows Approve or Reject | FR-13, FR-14, BR-09 | TEST-89 | **Verified**: failed on `cb800c9`, pass on `be5e11c` and on `v0.2.0` (`61c521a`) |

F-06 runs (raw output in `docs/sprints/sprint-2/evidence/F-06/`): RED `cb800c9` (tests only): server 29 failed / 29 passed in the six changed files, client 10 failed / 43 passed; every failure an assertion (`404` for the missing routes, missing fields or elements). GREEN `be5e11c`: server typecheck OK, 215 passed; client typecheck OK, 53 passed; E2E 4 passed; 0 skipped. `55db3d9` corrects one RED assertion (the path field is named `params.id`, as TEST-48 (f) already accepts); the status check is unchanged. Verified after the Sprint 2 release.

### 5.4 F-07 Multi-unit checkout and loan lists (contract `docs/sprints/sprint-2/F-07-multi-unit-checkout.md` v1.0, #77, PR #82)

| AC | Expected outcome | Requirements | Tests | Status |
| --- | --- | --- | --- | --- |
| AC-90 | A Custodian checks out an `APPROVED` request with one `AVAILABLE` unit per quantity on each line: one `ACTIVE` loan per unit, every unit `ON_LOAN`, the request `CHECKED_OUT`, and every loan and the request share one `dueAt` | FR-17, BR-02, BR-06 | TEST-90 | **Verified**: failed on `29d8600`, pass on `e7387f9` and on `v0.2.0` (`61c521a`) |
| AC-91 | The shared `dueAt` is `computeDueAt(checkout time, loanDays)` (D-21); for a request without `loanDays` it uses the smallest `maxLoanDays` among its item types. The due date preview with `days` returns `computeDueAt(now, days)`, also for `days` above the item type's maximum, and rejects a `days` outside 1 to 365 with `400` | FR-17, BR-08, D-16, D-21 | TEST-91 | **Verified**: failed on `29d8600`, pass on `e7387f9` and on `v0.2.0` (`61c521a`) |
| AC-92 | Checkout of a request that is not `APPROVED` (`PENDING`, `REJECTED`, `CANCELLED`, `CHECKED_OUT`) is rejected with `409 INVALID_STATE` and nothing changes | FR-17, SRS 8.2 | TEST-92 | **Verified**: failed on `29d8600`, pass on `e7387f9` and on `v0.2.0` (`61c521a`) |
| AC-93 | A body whose entries do not give every line exactly its quantity, or names a line of another request, is rejected with `400 VALIDATION_FAILED` naming the problem, and nothing changes | FR-17, BR-06 | TEST-93 | **Verified**: failed on `29d8600`, pass on `e7387f9` and on `v0.2.0` (`61c521a`) |
| AC-94 | A body that names the same unit twice, or has more than 100 entries or an unknown field, is rejected with `400 VALIDATION_FAILED`, and nothing changes | FR-17 | TEST-94 | **Verified**: failed on `29d8600`, pass on `e7387f9` and on `v0.2.0` (`61c521a`) |
| AC-95 | If any named unit is not `AVAILABLE` (`ON_LOAN`, `MAINTENANCE`, `RETIRED`) or belongs to another item type, the whole checkout is rejected with `409` and no unit, loan, request or history row changes, even for the units that were valid | BR-02, BR-12 | TEST-95 | **Verified**: failed on `29d8600`, pass on `e7387f9` and on `v0.2.0` (`61c521a`) |
| AC-96 | Two simultaneous checkouts that share a unit produce exactly one success; the other request stays `APPROVED` and none of its units changes; no deadlock with two shared units | BR-03, NFR-05 | TEST-96 | **Verified**: failed on `29d8600`, pass on `e7387f9` and on `v0.2.0` (`61c521a`) |
| AC-97 | A checkout of n units writes one request entry, n unit entries and n loan entries with the Custodian and one timestamp | BR-16, NFR-09 | TEST-97 | **Verified**: failed on `29d8600`, pass on `e7387f9` and on `v0.2.0` (`61c521a`) |
| AC-98 | A Borrower's loan list holds only their own loans with item type, asset tag, request, checkout time and due date, earliest due first, and no `borrower` key | FR-18, BR-05 | TEST-98 | **Verified**: failed on `29d8600`, pass on `e7387f9` and on `v0.2.0` (`61c521a`) |
| AC-99 | A Custodian's loan list holds every Borrower's loans with the Borrower; `status=RETURNED` lists returned loans; an unknown `status` gives `400` | FR-19 | TEST-99 | **Verified**: failed on `29d8600`, pass on `e7387f9` and on `v0.2.0` (`61c521a`) |
| AC-100 | A Borrower calling checkout gets `403`; checkout and the loan list without a session give `401`; the body has only `error` and nothing changes | NFR-01, NFR-02, BR-17 | TEST-100 | **Verified**: failed on `29d8600`, pass on `e7387f9` and on `v0.2.0` (`61c521a`) |
| AC-101 | The checkout dialog lists the `AVAILABLE` units per line, enables confirm only when every line has its quantity of distinct units, shows the preview due date for the request's loan length, and shows all asset tags and the due date on success; the loans pages show their rows and a loading, an empty and an error state | FR-17, FR-18, FR-19, NFR-12 | TEST-101 | **Verified**: failed on `29d8600`, pass on `e7387f9` and on `v0.2.0` (`61c521a`) |

F-07 runs (raw output in `docs/sprints/sprint-2/evidence/F-07/`): RED `29d8600` (tests only): server 42 failed / 201 passed, client 22 failed / 40 passed, E2E 3 failed / 1 passed; every server and client failure an assertion. `d209aaf` corrects one RED assertion in TEST-32 that still expected `PENDING` (F07-D8). GREEN `e7387f9`: server typecheck OK, 243 passed; client typecheck OK, 62 passed; E2E 4 passed; 0 skipped. F07-D8 test revisions are listed in the F-07 PR. Verified after the Sprint 2 release.

### 5.5 F-08 Returns: return all and early return (contract `docs/sprints/sprint-2/F-08-returns.md` v1.1, #78, PR #83)

| AC | Expected outcome | Requirements | Tests | Status |
| --- | --- | --- | --- | --- |
| AC-102 | Return all with every loan `GOOD`: every loan `RETURNED` with `returnedAt` and `returnedBy` the Custodian, every unit `AVAILABLE`, the request `RETURNED`, and the item types' available counts rise by the returned units | FR-20, BR-11 | TEST-102 | **Verified**: failed on `73a54a3`, pass on `a31432f` and on `v0.2.0` (`61c521a`) |
| AC-103 | A loan returned `DAMAGED` sends its unit to `MAINTENANCE`, and that unit is not counted as available and cannot be checked out | BR-11, FR-20, FR-21 | TEST-103 | **Verified**: failed on `73a54a3`, pass on `a31432f` and on `v0.2.0` (`61c521a`) |
| AC-104 | A condition left out is `GOOD` | FR-20 | TEST-104 | **Verified**: failed on `73a54a3`, pass on `a31432f` and on `v0.2.0` (`61c521a`) |
| AC-105 | An early return of one loan returns that loan and unit only; the request stays `CHECKED_OUT` while another loan is `ACTIVE`, and becomes `RETURNED` with the last one | FR-21 | TEST-105 | **Verified**: failed on `73a54a3`, pass on `a31432f` and on `v0.2.0` (`61c521a`) |
| AC-106 | Return all that leaves out an active loan, lists a loan twice or names a loan of another request, and any unknown field or condition, is rejected with `400` naming the problem, and nothing changes | FR-20 | TEST-106 | **Verified**: failed on `73a54a3`, pass on `a31432f` and on `v0.2.0` (`61c521a`) |
| AC-107 | Returning a request that is not `CHECKED_OUT`, an early return of a loan that is not `ACTIVE`, or a return-all that names a loan of this request which is no longer `ACTIVE`, gives `409 INVALID_STATE` naming the state; an unknown request or loan gives `404`; nothing changes | FR-20, FR-21 | TEST-107 | **Verified**: failed on `73a54a3`, pass on `a31432f` and on `v0.2.0` (`61c521a`) |
| AC-108 | Concurrent returns of the same loans return each loan once; exactly one call moves the request to `RETURNED`; every call writes history only for what it changed | NFR-05, BR-16, NFR-09 | TEST-108 | **Verified**: failed on `73a54a3`, pass on `a31432f` and on `v0.2.0` (`61c521a`) |
| AC-109 | A Borrower calling either return endpoint gets `403`, a call without a session `401`, nothing changes; the Return all and Return this unit controls appear only for Custodians on `CHECKED_OUT` requests and `ACTIVE` loans, and the dialogs default every condition to Good | NFR-01, NFR-02, BR-17, NFR-12 | TEST-109 | **Verified**: failed on `73a54a3`, pass on `a31432f` and on `v0.2.0` (`61c521a`) |

F-08 runs (raw output in `docs/sprints/sprint-2/evidence/F-08/`): RED `73a54a3` (tests only, on the F-07 branch): server 18 failed / 242 passed, client 3 failed / 63 passed; every failure an assertion. GREEN `a31432f`: server typecheck OK, 260 passed; client typecheck OK, 66 passed; E2E 4 passed; 0 skipped. Verified after the Sprint 2 release.

### 5.6 F-09 Catalog management (contract `docs/sprints/sprint-2/F-09-catalog-management.md` v1.0, #79, PR #86)

| AC | Expected outcome | Requirements | Tests | Status |
| --- | --- | --- | --- | --- |
| AC-110 | A Custodian creates a category with a name, an optional description and default limits; it is returned with `201` and appears in the catalog with no item types | FR-23 | TEST-110 | **Verified**: failed on `567c530`, pass on `4aec247` and on `v0.2.0` (`61c521a`) |
| AC-111 | A Custodian edits a category's name, description or default limits; only the sent fields change; changed defaults do not change the limits of its existing item types | FR-23, D-08 | TEST-111 | **Verified**: failed on `567c530`, pass on `4aec247` and on `v0.2.0` (`61c521a`) |
| AC-112 | A category or item type body with a blank or over-long name, a limit outside its bounds, an unknown field or no field on an edit is rejected with `400 VALIDATION_FAILED` naming the field; a name already used, in any letter case, gives `409 NAME_TAKEN`; an unknown category or item type ID gives `404`; nothing changes | FR-23 | TEST-112 | **Verified**: failed on `567c530`, pass on `4aec247` and on `v0.2.0` (`61c521a`) |
| AC-113 | A Custodian creates an item type in a category with a description and limits; limits left out are copied from the category's defaults; it appears in the catalog and its detail with 0 available; an unknown `categoryId` gives `404` and nothing is stored | FR-23, D-08 | TEST-113 | **Verified**: failed on `567c530`, pass on `4aec247` and on `v0.2.0` (`61c521a`) |
| AC-114 | A Custodian edits an item type's description, kit flag, limits or category; the new limits are stored and are what the next request create and edit read (checked in F-04 TEST-66 (e) and TEST-67 (e)); existing `PENDING` and `APPROVED` requests keep their lines | FR-23, BR-07, BR-08 | TEST-114 | **Verified**: failed on `567c530`, pass on `4aec247` and on `v0.2.0` (`61c521a`) |
| AC-115 | A Custodian adds a unit with an asset tag: it is stored in upper case as `AVAILABLE`, the item type's available count rises by one, and one `UNIT` history entry `CREATED` → `AVAILABLE` with the Custodian is written | FR-24, BR-16 | TEST-115 | **Verified**: failed on `567c530`, pass on `4aec247` and on `v0.2.0` (`61c521a`) |
| AC-116 | Adding a unit with a badly formed asset tag gives `400`; with a tag already used by any unit of any item type, in any letter case, `409 ASSET_TAG_TAKEN`; for an unknown item type `404`; nothing is stored | FR-24, A-07 | TEST-116 | **Verified**: failed on `567c530`, pass on `4aec247` and on `v0.2.0` (`61c521a`) |
| AC-117 | A Custodian marks a `MAINTENANCE` unit repaired: it becomes `AVAILABLE`, counts as available and can be checked out, and one history entry `MAINTENANCE` → `AVAILABLE` is written; repairing a unit in any other state gives `409 INVALID_STATE` and nothing changes | FR-25, BR-11, BR-16 | TEST-117 | **Verified**: failed on `567c530`, pass on `4aec247` and on `v0.2.0` (`61c521a`) |
| AC-118 | A Custodian retires an `AVAILABLE` or a `MAINTENANCE` unit: it becomes `RETIRED`, no longer counts as available and one history entry is written; retiring an `ON_LOAN` or `RETIRED` unit gives `409 INVALID_STATE` and nothing changes; a checkout that names a retired unit is rejected with `409 UNIT_NOT_AVAILABLE` | FR-26, BR-12, BR-16 | TEST-118 | **Verified**: failed on `567c530`, pass on `4aec247` and on `v0.2.0` (`61c521a`) |
| AC-119 | A retire racing a checkout of the same unit, two adds of the same asset tag, and two creates of the same category name, also in another letter case, each end with exactly one success and one `409`, with history only for the success | BR-12, NFR-05, A-07 | TEST-119 | **Verified**: failed on `567c530`, pass on `4aec247` and on `v0.2.0` (`61c521a`) |
| AC-120 | Each of the seven catalog management endpoints answers a Borrower with `403 FORBIDDEN` and a call without a session with `401 UNAUTHENTICATED`, with only the `error` object, and nothing changes | NFR-01, NFR-02 | TEST-120 | **Verified**: failed on `567c530`, pass on `4aec247` and on `v0.2.0` (`61c521a`) |
| AC-121 | The Manage catalog page lists categories with their defaults and item types with their limits and available counts, with loading, empty and error states; the forms create and edit categories and item types and show `NAME_TAKEN` under the name; the units page lists units with their state, adds a unit, offers Mark repaired only on `MAINTENANCE` and Retire only on `AVAILABLE` and `MAINTENANCE` with a confirmation; a Borrower sees the Forbidden page at `/manage` | FR-23 to FR-26, NFR-12 | TEST-121 | **Verified**: failed on `567c530`, pass on `4aec247` and on `v0.2.0` (`61c521a`) |

## 6. Sprint 3 acceptance criteria and planned tests

Copied from the Sprint 3 engineering contracts when each is merged into `staging`, before any of its code. AC-n is verified by TEST-n (section 1). Blocks claimed in the Sprint 3 Issues: F-10 122 to 131 (#107), F-11 132 to 141 (#108), F-12 142 to 149 (#109), F-13 150 to 157 (#110), F-14 158 to 163 (#111), SR-03 164 to 171 (#112). Every status is **Planned** until the feature's implementation PR records its RED and GREEN runs and the tested commit here. A contract revised after this copy wins; its revision row names the change.

### 6.1 F-10 Reservation and expiry of approved requests (contract `docs/sprints/sprint-3/F-10-reservation-expiry.md` v1.1, #107)

| AC | Expected outcome | Requirements | Tests | Status |
| --- | --- | --- | --- | --- |
| AC-122 | `pickupWindowEnd` gives the window end of every row of 3.4 (48 hours on Monday to Friday ICT, weekends skipped, a weekend approval counted from Monday 00:00) | FR-15, D-22 | TEST-122 | **Implemented**: failed on `e6ef5f9`, pass on `a9ce42c` (code `4ccd16e`) |
| AC-123 | An `APPROVED` request read 1 ms before its window end is `APPROVED` with `pickupBy` = the window end; read at the window end it is `EXPIRED`, for its Borrower and for a Custodian, in the list and the detail. Exactly one history entry is written: `STATUS_CHANGED` `APPROVED` → `EXPIRED`, System actor, `occurredAt` = the window end; a second read writes none | FR-15, BR-13, BR-16, NFR-09, D-23, F10-D3 | TEST-123 | **Implemented**: failed on `e6ef5f9`, pass on `a9ce42c` (code `4ccd16e`) |
| AC-124 | `availableCount` in `GET /api/categories` and `GET /api/item-types/:id` is the `AVAILABLE` units minus the quantities of `APPROVED` requests, never below 0; a `PENDING` request reserves nothing; checkout, cancel and expiry each release the reservation | BR-01, BR-13, D-15, F10-D2 | TEST-124 | **Implemented**: failed on `e6ef5f9`, pass on `a9ce42c` (code `4ccd16e`) |
| AC-125 | A create or edit that needs more units than the unreserved count is rejected with `409 ITEM_TYPE_UNAVAILABLE` and nothing is stored; once the reserving request has expired, the same create succeeds. An expired request no longer blocks the same item type (BR-04) and no longer counts toward the 5-unit limit (BR-14) | BR-01, BR-04, BR-14, D-20, D-23 | TEST-125 | **Implemented**: failed on `e6ef5f9`, pass on `a9ce42c` (code `4ccd16e`) |
| AC-126 | Approving a request whose line needs more units than are available after the other `APPROVED` requests' reservations is rejected with `409 ITEM_TYPE_UNAVAILABLE` naming the first short line, with one `details` entry per short line; the request stays `PENDING` and nothing is written | BR-01, BR-13, F10-D5 | TEST-126 | **Implemented**: failed on `e6ef5f9`, pass on `a9ce42c` (code `4ccd16e`) |
| AC-127 | Checkout of a request whose window has ended is rejected with `409 REQUEST_EXPIRED`; no loan is created and no unit changes; the request then reads as `EXPIRED` with one System entry. Checkout 1 ms before the window end succeeds | BR-13, FR-17, F10-D4 | TEST-127 | **Implemented**: failed on `e6ef5f9`, pass on `a9ce42c` (code `4ccd16e`) |
| AC-128 | After the window end, cancel and reject of the request give `409 INVALID_STATE` naming `EXPIRED`, and nothing else changes | BR-10, SRS 8.2 | TEST-128 | **Implemented**: failed on `e6ef5f9`, pass on `a9ce42c` (code `4ccd16e`) |
| AC-129 | Two simultaneous reads of an ended `APPROVED` request leave it `EXPIRED` with exactly one history entry | NFR-05, NFR-09, D-23 | TEST-129 | **Implemented**: failed on `e6ef5f9`, pass on `a9ce42c` (code `4ccd16e`) |
| AC-130 | Two simultaneous approvals of two requests that each fit the unreserved units but not together give one `200` and one `409 ITEM_TYPE_UNAVAILABLE`; the reserved quantity never exceeds the `AVAILABLE` units | BR-01, BR-13, NFR-05, F10-D6 | TEST-130 | **Implemented**: failed on `e6ef5f9`, pass on `a9ce42c` (code `4ccd16e`) |
| AC-131 | The UI shows "Pick up by …" for `APPROVED` requests and "Not picked up by …" with the Expired badge for `EXPIRED` ones on My requests, request detail and All requests; the Custodian history shows the System entry; `REQUEST_EXPIRED` in the checkout dialog and `ITEM_TYPE_UNAVAILABLE` in the approve dialog are shown as the dialog's alert | FR-15, BR-13, NFR-12 | TEST-131 | **Implemented**: failed on `e6ef5f9`, pass on `a9ce42c` (code `4ccd16e`) |

### 6.2 F-11 Overdue status and borrowing limits (contract `docs/sprints/sprint-3/F-11-overdue-limits.md` v1.2, #108)

| AC | Expected outcome | Requirements | Tests | Status |
| --- | --- | --- | --- | --- |
| AC-132 | A request is reported `overdue: true` exactly when it is `CHECKED_OUT` and has an `ACTIVE` loan with `dueAt` before now; at `dueAt` exactly, after every unit is returned, and for every other state it is `false`. Both roles see the same value for the requests they may read | FR-22, F11-D1, F11-D2 | TEST-132 | **Implemented**: failed on `a5419ab`, pass on `4763dcc` |
| AC-133 | `GET /api/requests?overdue=true` returns every overdue request for a Custodian and only the caller's own for a Borrower, earliest due first; a request that is not overdue is never listed; `overdue=false`, `overdue=yes` and `overdue=true&status=CHECKED_OUT` give `400`; no session gives `401` | FR-22, BR-05, NFR-01, F11-D7, F11-D8 | TEST-133 | **Implemented**: failed on `a5419ab`, pass on `4763dcc` |
| AC-134 | A Borrower with an overdue request cannot create a request: `409 OVERDUE_BLOCK` naming the oldest overdue request, and nothing is stored. After every unit of it is returned (early returns or return all), the same create succeeds. A loan that is due later, or due now exactly, does not block | BR-15, D-14, F11-D3, F11-D4 | TEST-134 | **Implemented**: failed on `a5419ab`, pass on `4763dcc` |
| AC-135 | The overdue block also applies to editing the Borrower's own `PENDING` request; nothing changes | BR-15, BR-10 | TEST-135 | **Implemented**: failed on `a5419ab`, pass on `4763dcc` |
| AC-136 | A create is rejected with `409 BORROW_LIMIT` when the Borrower's `ACTIVE` loans plus the line quantities of their `PENDING` and `APPROVED` requests plus the new quantities exceed 5; a total of exactly 5 is allowed; `CANCELLED`, `REJECTED` and `RETURNED` requests and `RETURNED` loans do not count; a kit counts as one unit | BR-14, D-20, F11-D5 | TEST-136 | **Implemented**: failed on `a5419ab`, pass on `4763dcc` |
| AC-137 | On edit the edited request's own current lines are not counted, so an edit that keeps the total at or below 5 succeeds and one that goes above it is rejected with `409 BORROW_LIMIT`; nothing changes on rejection | BR-14, BR-10 | TEST-137 | **Implemented**: failed on `a5419ab`, pass on `4763dcc` |
| AC-138 | The checks run in the order of 3.5: an unknown item type gives `404` before BR-15; an overdue Borrower over the limit gets `OVERDUE_BLOCK`; a Borrower with a duplicate open request and over the limit gets `DUPLICATE_OPEN_REQUEST`; a request over the limit with too few available units gets `BORROW_LIMIT` | BR-14, BR-15, F04-D3 | TEST-138 | **Implemented**: failed on `a5419ab`, pass on `4763dcc` |
| AC-139 | Two simultaneous creates by one Borrower that are each within the limit but exceed it together produce exactly one request; the other is rejected with `BORROW_LIMIT` | BR-14, NFR-05, DD-05 | TEST-139 | **Implemented**: failed on `a5419ab`, pass on `4763dcc` |
| AC-140 | The UI marks overdue requests "Overdue" on My requests, request detail and All requests, and the Custodian Overdue page lists them with the units not returned, the due date and the days overdue, with loading, empty and error states; a Borrower opening `/overdue` sees the Forbidden page and has no Overdue link | FR-22, NFR-12 | TEST-140 | **Implemented**: failed on `392a000`, pass on `c04cbb5` |
| AC-141 | In the request form, `OVERDUE_BLOCK` and `BORROW_LIMIT` are shown as an alert with the API message and the entered lines and loan length are kept | BR-14, BR-15 | TEST-141 | **Implemented**: passes on `a5419ab` before the change and on `4763dcc` (the form already shows any 409 message; no client change) |

### 6.3 F-12 Search and filter the catalog (contract `docs/sprints/sprint-3/F-12-search-filter.md` v1.1, #109)

| AC | Expected outcome | Requirements | Tests | Status |
| --- | --- | --- | --- | --- |
| AC-142 | `search` returns exactly the item types whose name contains the trimmed text ignoring case; `%` and `_` are matched literally | FR-06, F12-D1 | TEST-142 | **Implemented**: failed on `82da7ee`, pass on `a8a2b09` |
| AC-143 | `categoryId` returns only that category's item types; an unknown category gives `404 NOT_FOUND` | FR-06, F12-D2 | TEST-143 | **Implemented**: failed on `82da7ee`, pass on `a8a2b09` |
| AC-144 | `available=true` returns only item types with at least one available unit, with the same `availableCount` as `GET /api/categories`; an item type whose units are all `ON_LOAN`, `MAINTENANCE` or `RETIRED` is left out | FR-06, BR-01, F12-D3 | TEST-144 | **Implemented**: failed on `82da7ee`, pass on `a8a2b09` |
| AC-145 | Filters combine with AND; no match gives `200` with an empty `items`; with no filter every item type is returned; the order is category name, item type name, `id` | FR-06, F12-D4 | TEST-145 | **Implemented**: failed on `82da7ee`, pass on `a8a2b09` |
| AC-146 | A blank or over-100-character `search`, a non-numeric or zero `categoryId`, `available` other than `true`, or an unknown query field gives `400 VALIDATION_FAILED` naming the field; no session gives `401`; both roles get the same `200` result | FR-06, NFR-01, NFR-08 | TEST-146 | **Implemented**: failed on `82da7ee`, pass on `a8a2b09` |
| AC-147 | Each returned item has exactly the F04-D6 fields, with no unit IDs or asset tags | FR-06, F12-D7 | TEST-147 | **Implemented**: failed on `82da7ee`, pass on `a8a2b09` |
| AC-148 | On the Catalog page, typing a name, choosing a category or ticking "Available only" shows only the matching item types grouped by category, keeps the filters in the URL across a reload, and a Borrower can still request a filtered item type | FR-06, F12-D6 | TEST-148 | **Implemented**: failed on `82da7ee`, pass on `a8a2b09`; case (f) after review failed on `db96314`, pass on `18f5df3` |
| AC-149 | The page shows "Loading…", the error with "Try again", and "No item types match these filters." with **Clear filters**, which resets every control and the URL; the three controls have labels and stack below 768 px; invalid filter values in the URL are handled as F12-D8 | FR-06, NFR-12, SR-04 | TEST-149 | **Implemented**: failed on `82da7ee`, pass on `a8a2b09` |

### 6.4 F-13 History per unit and per Borrower (contract `docs/sprints/sprint-3/F-13-history-views.md` v1.0, #110)

| AC | Expected outcome | Requirements | Tests | Status |
| --- | --- | --- | --- | --- |
| AC-150 | A Custodian's `GET /api/units/:id/history` returns the unit with its item type and state, every loan of the unit with its request, Borrower and Custodians, and every history entry that names the unit (its creation, each state change and each entry of its loans), newest first, with actor and time; no entry or loan of another unit | FR-27, BR-16, F13-D1, F13-D8 | TEST-150 | **Implemented**: failed on `6128d9c`, pass on `f947c04` |
| AC-151 | Unit history: a Borrower gets `403 FORBIDDEN`, no session `401`, an unknown unit `404`, `id` `abc` and any query field `400`; no call writes anything | NFR-01, NFR-02, NFR-08 | TEST-151 | **Implemented**: failed on `6128d9c`, pass on `f947c04` |
| AC-152 | A Borrower's `GET /api/history` returns exactly the `REQUEST` and `LOAN` entries of their own requests, newest first; never a `UNIT` entry and never an entry of another Borrower's request. Their own actions carry their user, Custodian actions `actor: null` with `actorRole: "CUSTODIAN"`, and System entries `actorType: "SYSTEM"` | FR-28, BR-05, NFR-02, F13-D2 | TEST-152 | **Implemented**: failed on `6128d9c`, pass on `f947c04` |
| AC-153 | A Custodian's `GET /api/history?borrowerId=B` returns the same entries as B sees, with every actor's user; without `borrowerId` it is `400` naming `borrowerId`; a `borrowerId` of an unknown user or of a Custodian is `404` | FR-28, F13-D3 | TEST-153 | **Implemented**: failed on `6128d9c`, pass on `f947c04` |
| AC-154 | A Borrower who sends `borrowerId` (another Borrower's or their own) gets `400 VALIDATION_FAILED` naming `borrowerId` and no data; no session gets `401`; no call writes anything | BR-05, NFR-01, NFR-02, F13-D3 | TEST-154 | **Implemented**: failed on `6128d9c`, pass on `f947c04` |
| AC-155 | After one full flow through the real endpoints (unit added, request created, edited, approved, checked out, returned damaged, unit repaired), the unit history and the Borrower history hold exactly the entries of 8.2 TEST-155, in that order | FR-27, FR-28, BR-16, NFR-09 | TEST-155 | **Implemented**: failed on `6128d9c`, pass on `f947c04` |
| AC-156 | The Borrower History page shows the table of 4.2 with the sentences of 4.4 and "You", "A Custodian" or "System", links each request, and has loading, empty and error states; both roles have a **History** link | FR-28, NFR-12 | TEST-156 | **Implemented**: failed on `6128d9c`, pass on `f947c04` |
| AC-157 | The Custodian unit history page shows the header, the Loans table and the History table of 4.3; the Borrower history page for `?borrowerId=` shows the Borrower's name; `/history` without it shows the F13-D7 message; a Borrower opening `/units/:id/history` sees the Forbidden page | FR-27, FR-28, NFR-02, NFR-12 | TEST-157 | **Implemented**: failed on `6128d9c`, pass on `f947c04` |

### 6.5 F-14 Inventory summary report (contract `docs/sprints/sprint-3/F-14-inventory-report.md` v1.1, #111)

| AC | Expected outcome | Requirements | Tests | Status |
| --- | --- | --- | --- | --- |
| AC-158 | For each item type, `available`, `onLoan`, `maintenance` and `retired` equal the counts of its units in those states and `totalUnits` is their sum; an item type with no unit is listed with zeros; rows are ordered by category name and item type name | FR-29, F14-D2 | TEST-158 | **Implemented**: failed on `bdeffcd`, pass on `e111146` |
| AC-159 | `activeLoans` counts the item type's `ACTIVE` loans; `overdueRequests` counts the distinct overdue requests (F11-D1) with an overdue `ACTIVE` loan of that item type, so a loan due later or exactly now is not counted | FR-29, FR-22, F11-D1 | TEST-159 | **Implemented**: failed on `bdeffcd`, pass on `e111146` |
| AC-160 | The totals row sums every column, except that `overdueRequests` counts each overdue request once; `generatedAt` is the server time of the report | FR-29, F14-D1, F14-D3 | TEST-160 | **Implemented**: failed on `bdeffcd`, pass on `e111146` |
| AC-161 | After a checkout, an early return marked damaged, a repair and a retire, the report changes exactly as the unit states and loans change | FR-29, BR-11, BR-12 | TEST-161 | **Implemented**: failed on `bdeffcd`, pass on `e111146` |
| AC-162 | A Borrower gets `403 FORBIDDEN`, a call without a session `401 UNAUTHENTICATED`, any query field `400 VALIDATION_FAILED`; nothing is written by any call | NFR-01, NFR-02, NFR-08, F14-D5 | TEST-162 | **Implemented**: failed on `bdeffcd`, pass on `e111146` |
| AC-163 | The Reports page shows the table with the totals row and "Generated …", reloads with **Refresh**, has loading, empty and error states, and is reachable only by a Custodian (a Borrower sees the Forbidden page and no Reports link) | FR-29, NFR-12 | TEST-163 | **Implemented**: failed on `bdeffcd`, pass on `e111146` |

### 6.6 SR-03 Hardening (contract `docs/sprints/sprint-3/SR-03-hardening.md` v1.1, #112)

TEST-164 and TEST-165 are measurements recorded as evidence files, and TEST-171 is the release checklist (contract 8.1).

| AC | Expected outcome | Requirements | Tests | Status |
| --- | --- | --- | --- | --- |
| AC-164 | With the performance data set (3.2) and the release's Docker image, every endpoint of 3.4 answers `200` with a 95th percentile of 30 calls at most 2,000 ms; the table and JSON are recorded with the image digest and the commit | NFR-11, D-24 | TEST-164 | Implemented: passed on the `v1.0.0-rc1` image built from `4006f4e` with `kithub_perf` (every row `200`; highest p95 48.3 ms, `GET /api/requests` as a Custodian); `evidence/SR-03/perf-release-image-rc1.md` |
| AC-165 | On the deployed service, the same endpoints, called with `GET` only, answer `200` with a 95th percentile at most 2,000 ms; the result is recorded with the Cloud Run revision; nothing in the deployed database changes except the measurement's own sessions and the D-23 expiry of requests whose window has ended (`APPROVED` → `EXPIRED`, one System entry each) | NFR-11, D-24, SR03-D3 | TEST-165 | Implemented: passed on the deployed revision `kithub-00014-7sm` (`4006f4e`): every row `200`, highest p95 64.9 ms (`GET /api/history?borrowerId=`, Custodian); counts before and after equal, no request expired; `evidence/SR-03/perf-deployed-rc1.md`, `deployed-rc1-counts.txt` |
| AC-166 | Every protected API route, without a session, answers `401 UNAUTHENTICATED` and no record data; the guard test fails if a registered route is missing from the route list | NFR-01, SR03-D4 | TEST-166 | **Implemented**: pass on `64b8e66` (regression suite, guard included); with the F-13 history routes and B2's history list, pass on `19d78fe` (server 474 passed) |
| AC-167 | Every route restricted to one role answers `403 FORBIDDEN` to the other role, and nothing changes in the database | NFR-02, BR-17 | TEST-167 | **Implemented**: pass on `64b8e66` (regression suite, guard included); with the F-13 history routes and B2's history list, pass on `19d78fe` (server 474 passed) |
| AC-168 | Every route that returns or acts on a Borrower-owned record answers `404 NOT_FOUND` to another Borrower (detail, edit, cancel), or leaves the record out of the list (requests, loans, overdue, history), with none of its fields | NFR-02, BR-05, DD-06 | TEST-168 | **Implemented**: pass on `64b8e66` (regression suite, guard included); with the F-13 history routes and B2's history list, pass on `19d78fe` (server 474 passed) |
| AC-169 | Every error status the API produces (`400`, `401`, `403`, `404`, `409`, `415`, `500`, and `404` for an unknown `/api` path) has the SR03-D5 shape, the `requestId` of the `X-Request-Id` header, and no internal detail | NFR-08 | TEST-169 | **Implemented**: pass on `64b8e66` (regression suite, guard included); with the F-13 history routes and B2's history list, pass on `19d78fe` (server 474 passed) |
| AC-170 | In a real browser on the built app: a Borrower searches the catalog and sends a request; a Custodian approves it and sees "Pick up by …", checks it out, opens Overdue (a prepared overdue request is listed), the inventory report and the unit history; the Borrower opens History and sees the steps. The Sprint 3 pages have no page-level horizontal scroll at 320, 768 and 1440 px | FR-06, FR-15, FR-22, FR-27 to FR-29, SDS 5.3 | TEST-170 | **Implemented**: pass on `951ce57` (written after F-10 to F-14, no RED, contract 8.1) |
| AC-171 | On the final release candidate: the Sprint 3 UAT cases are run (3.7), every High and Medium finding is fixed with a regression test, the whole server, client and E2E suites pass, CI is green, and the post-deploy check (health, ready, sign in as each role, one request from creation to return) passes on the deployed revision; all recorded in the release checklist | NFR-01 to NFR-12 (regression), SR03-D6 to SR03-D8 | TEST-171 | Planned |
