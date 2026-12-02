# F-11 evidence (#108)

Raw output files are kept exactly as recorded. Corrections are written here, not in the files.

There is no local PostgreSQL on the machine that wrote this feature, so the server suite was run in CI (`ci-docker.yml`, job `test-and-docker`, started with `gh workflow run ci-docker.yml --ref feature/108-overdue-limits`). The server files are the step "Install & Test Backend (Typecheck + Prisma Migrate + Seed + Vitest)" of that run, with the runner's timestamp prefix and ANSI colours removed. The client suite was run locally.

| File | Commit | What | Result |
| --- | --- | --- | --- |
| `red-server.txt` | `a5419ab` (tests only) | Server typecheck and whole suite on the pre-change code, CI run 45932516855 | Typecheck clean; 27 failed / 379 passed, all assertions |
| `red-client.txt` | client files as in `a5419ab` | Client typecheck and whole suite on the pre-change code | 107 passed, 0 failed (TEST-141 passes; see the notes) |
| `green-server.txt` | `4763dcc` | Server typecheck and whole suite, CI run 45933275728 | Typecheck clean; 406 passed, 0 failed |
| `green-client.txt` | `4763dcc` | Client typecheck and whole suite | 107 passed, 0 failed, 0 skipped |

Commits on `feature/108-overdue-limits`:

| Commit | What |
| --- | --- |
| `a5419ab` | RED: TEST-132 to TEST-139 and TEST-141, tests only |
| `e04d4ad` | Test fix: TEST-134 (e) signs in again after its 31-hour clock jump; this RED evidence |
| `a524ed2` | GREEN code: `request-rules.ts`, `requests.service.ts`, `requests.view.ts`, `requests.schemas.ts` |
| `4763dcc` | Test fix: the older exact-key tests TEST-09 and TEST-18 name the new `overdue` field; TEST-133 (c) to (e) accept `query.overdue` |

Notes:

- Every RED failure is an assertion: a missing function (`expected 'undefined' to be 'function'`), `201` where `409` is expected, a missing `overdue` field, or the wrong order of the overdue list. None is an import or type error.
- Two RED failures were not caused by the missing feature, and were fixed in the tests:
  - TEST-134 (d), (e) got `401` where `201` was expected. The test moved the clock 31 hours forward (`NOW` to `LATER`), past the 8-hour session (`SESSION_TTL_HOURS` default), so the cookie had expired. Fixed in `e04d4ad` by signing in again after the jump. With the fix, TEST-134 (d), (e) pass on the pre-change code, as a "does not block" case should.
  - TEST-133 (c) to (e) expected the detail field `overdue`. The API names a query field `query.overdue` (`zodIssuesToDetails`, as `query.status` in TEST-99 (c)). On the pre-change code the request was still `400`, because the strict schema did not know `overdue`. Fixed in `4763dcc` to accept `overdue` or `query.overdue`, the same check as TEST-99 (c).
- The GREEN run of `a524ed2` (CI run 45932997574) had 403 passed / 3 failed: the TEST-133 field name above, and TEST-09 and TEST-18, whose exact key lists did not include the new `overdue` field (contract 5.1 adds it to every request). No application code changed after `a524ed2`.
- TEST-141 (AC-141) passes before the change. The request form already shows any `409` as an alert with the API message and keeps the entered lines and loan length (F-04, F-05), so the new `OVERDUE_BLOCK` and `BORROW_LIMIT` codes needed no client change. TEST-141 is kept as a guard.
- AC-140 (the Overdue marker and the Custodian `/overdue` page) is not built in this PR and stays Planned in `docs/features.md` 6.2. The API it needs, `overdue` on every request and `GET /api/requests?overdue=true`, is here.
- TEST-138 (b) and (c) use the HC-SR04 item type where contract 3.4 names the Arduino. The rule order they check does not depend on the item type (review of PR #117, not blocking).
- Review of PR #117 (request changes): the held units were read in two statements, so a checkout committing between them could be missed by both and undercount the total. The count is now one SQL statement with one snapshot (`requests.service.ts`, `assertRequestRules`); the values and the existing tests are unchanged. Results of that commit are in the PR.

## AC-140: Overdue marker and Custodian `/overdue` page (#108, second PR)

Run on a machine with the test database, so every suite ran locally.

| File | Commit | What | Result |
| --- | --- | --- | --- |
| `red-client-ac140.txt` | `f9d1a83`, rebased as `392a000` (tests only) | Client typecheck and whole suite on the pre-change code | Typecheck clean; 8 failed / 114 passed, all assertions |
| `green-client-ac140.txt` | `b64dd88`, rebased as `c04cbb5` | Client typecheck and whole suite | Typecheck clean; 122 passed, 0 failed, 0 skipped |

Commits on `feature/108-ac140-overdue-ui`, stacked on `docs/122-d2-01-control-chars` (PR #123) because both bump the `features.md` and `traceability.md` versions:

| Commit | What |
| --- | --- |
| `392a000` | RED: TEST-140 in `client/tests/overdue.test.tsx`, tests only |
| `c04cbb5` | GREEN: `OverdueMarker`, `daysOverdueText`, `fetchOverdueRequests`, `/overdue` route and page, nav link, styles |

The raw files name `f9d1a83` and `b64dd88`, the commits as first made on `staging` `4490292`. They were then rebased onto PR #123, which changes only `docs/`; `git diff f9d1a83 392a000 -- client` and `git diff b64dd88 c04cbb5 -- client` are both empty, so the client runs are the same.

Notes:

- Every RED failure is an assertion: "Unable to find an element with the text: Overdue" on My requests, All requests and the detail due line, and the missing `/overdue` page (the app shows Not found, so the heading, the empty and error texts and the Forbidden page are not found). The test imports no new module: it renders `App` with `fetch` stubbed (`tests/fetch-stub.ts`).
- TEST-140 (a) "a request that is not overdue keeps the plain due line" passes on RED as well. It is the negative case of the same AC and guards against a marker shown on every checked-out request.
- First GREEN try: the detail line put "Overdue" in its own `<span>`, so Testing Library's text match for "Due 4 Dec 2026, 17:00 · Overdue" did not find one element with that text. The code was changed (the whole line is one paragraph of text), not the test.
- No server code changed. The server suite and E2E were run on the GREEN commit for regression (PR body).
