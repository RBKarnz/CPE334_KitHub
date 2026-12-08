# KitHub Release Checklist (`v1.0.0`)

| Field | Value |
| --- | --- |
| Product | KitHub, a web-based inventory and borrowing system |
| Course | CPE 334, Final Delivery |
| Version | 1.0 |
| Date | 2026-12-08 |
| Authors | Methipat Mansap (67070501071), Teerakarn Noiruksa (67070501062), Section 1, team TH-037 "FREE ROBUX" |
| Purpose | The final release check, AC-171 and TEST-171 of [SR-03](SR-03-hardening.md) (SR03-D8): the commit, the CI run and the deployed revision, with the evidence for each item in one place |
| Status | All items for `v1.0.0-rc1` are Done; all ten Sprint 3 UAT cases PASS. The `v1.0.0` column and item 12 can only be known after this file is released: they are recorded in a comment on the `v1.0.0` release PR and in Part D of the final report, so the tagged commit is not changed afterwards |

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 0.1 | 2026-12-05 | Methipat Mansap | Draft (#112): release identity and AC-171 items for `v1.0.0-rc1`; open items for 8 Dec 2026 |
| 0.2 | 2026-12-06 | Methipat Mansap | Review of #138: item 1 lists the screenshots UAT3-E01 to UAT3-E31 of the UAT3-05 to UAT3-09 run; section 4 names both forms of evidence; item 2 Done after #137 was merged |
| 0.3 | 2026-12-08 | Methipat Mansap | Items 1, 1a, 1b and 3 Done: UAT3-03 and UAT3-10 PASS (#139); rollback target of the final release is `kithub-00015-wwd`; section 4 names UAT3-03 and UAT3-10 in the evidence forms and records #18's expiry |
| 1.0 | 2026-12-08 | Methipat Mansap | Ready for the `v1.0.0` release: status says where the final-release column and item 12 are recorded |

## 1. What TEST-171 needs

AC-171: on the final release candidate, the Sprint 3 UAT cases are run (SR-03 3.7), every High and Medium finding is fixed with a regression test, the whole server, client and E2E suites pass, CI is green, and the post-deploy check (health, ready, sign in as each role, one request from creation to return) passes on the deployed revision.

TEST-171 passes when every item of section 3 is ticked with its evidence and no High or Medium finding is open.

## 2. Release identity

| Item | Release candidate `v1.0.0-rc1` | Final release `v1.0.0` |
| --- | --- | --- |
| Release PR | #132 (`staging` into `main`), head `f68eb6a` | `<PR>` (opened by Teerakarn Noiruksa after UAT3-03 and UAT3-10 are recorded) |
| Commit on `main` | `4006f4eacd4288cd2201af35e352883109e9230f` | `<commit>` |
| Tag | `v1.0.0-rc1` on `4006f4e` | `v1.0.0` on `<commit>` |
| CI on the release PR | [47084532625](https://github.com/RBKarnz/CPE334_KitHub/actions/runs/47084532625): `test-and-docker` success on `f68eb6a` | `<run>` |
| Deploy demo run | [47096431860](https://github.com/RBKarnz/CPE334_KitHub/actions/runs/47096431860): `test-and-docker` and `deploy` success, 3 Dec 2026 | `<run>` |
| Image | `kithub/kithub:4006f4eacd4288cd2201af35e352883109e9230f` | `<image>` |
| Digest | `sha256:64d79e7a9fdeac4b569c1be22f36feb62f3a151a6b53b97f81e7c1dae48591f8` | `<digest>` |
| Cloud Run revision | `kithub-00014-7sm`, 100% of traffic | `<revision>` |
| Migration | None in this release (`server/prisma` unchanged) | `<none or name>` |
| Rollback target | `a208f7a`, revision `kithub-00013-wxj` | `4006f4e`, revision `kithub-00015-wwd` (same image as `kithub-00014-7sm`) |

## 3. Checklist

Status: **Done** (evidence recorded), **Open** (to be done, with owner and date).

| # | Item (AC-171) | Evidence | Status |
| --- | --- | --- | --- |
| 1 | Sprint 3 UAT cases run on the release candidate, each by the student who did not build the feature (SR03-D6) | [uat-cases.md](uat-cases.md) section 6: UAT3-01, UAT3-02, UAT3-04 (Methipat Mansap, #136), UAT3-05 to UAT3-09 (Teerakarn Noiruksa, #135) and UAT3-03, UAT3-10 (Methipat Mansap, #139), all PASS. References for UAT3-05 to UAT3-09: screenshots UAT3-E01 to UAT3-E31 in the team's evidence folder (uat-cases.md section 6) | Done (10 of 10) |
| 1a | UAT3-03, expiry after 48 business hours | Request #18 (HC-SR04 ultrasonic sensor × 1) read as Expired, "Not picked up by 8 Dec 2026, 15:23", with one System entry "Request APPROVED → EXPIRED" at 15:23; HC-SR04 back to 3 available. Run 8 Dec 2026, 16:33 to 16:36 on `kithub-00014-7sm` (#139) | Done |
| 1b | UAT3-10, persistence after a redeploy | Same-image redeploy: Deploy demo run [48031236169](https://github.com/RBKarnz/CPE334_KitHub/actions/runs/48031236169), `image_tag` `4006f4e`, revision `kithub-00015-wwd`, smoke test passed. Request #16's loan and history and Overdue #4 unchanged, 8 Dec 2026, 16:37 to 16:39 (#139) | Done |
| 2 | Lab 6 cases re-tested on the release candidate | [uat-cases.md](uat-cases.md) section 5: UAT-01 to UAT-06 all PASS on `kithub-00014-7sm`, run inside the team (#137, merged as `f177c82`) | Done |
| 3 | Every High and Medium finding fixed with a regression test (SR03-D7) | No finding was raised in any UAT run, including UAT3-03 and UAT3-10: no Issue with High, Medium or Low severity. Corrections to case inputs (uat-cases.md v1.1) were not defects | Done |
| 4 | Server suite passes | 474 passed (SR-03 evidence in `evidence/SR-03/`, #129); #130 and #131 changed no server code, and CI run 47084532625 ran the suite on the release head | Done |
| 5 | Client suite passes | 151 passed (#131 evidence) | Done |
| 6 | E2E suite passes | 7 passed, including TEST-170 walkthrough and narrow-screen check (#130, `evidence/SR-03/walkthrough/e2e.txt`) | Done |
| 7 | CI green | Run 47084532625 on the release PR head and run 47096431860 on `main`, both success | Done for `rc1`; final run `<run>` |
| 8 | Post-deploy check: health and ready | `/api/health` 200 `{"status":"ok"}`; `/api/ready` 200 `{"status":"ready","db":"connected"}` (comment on #132, 3 Dec 2026) | Done for `rc1` |
| 9 | Post-deploy check: sign in as each role | `borrower1` (Borrower) and `custodian1` (Custodian) signed in; a Borrower gets 403 on Custodian routes and no session gets 401 (comment on #132) | Done for `rc1` |
| 10 | Post-deploy check: one request from creation to return | Request #14 (ESP32 DevKitC × 1): created, approved ("Pick up by 7 Dec 2026, 22:24"), checked out (KH-ESP-0002, due 7 Dec 2026, 17:00), returned Good (comment on #132) | Done for `rc1` |
| 11 | NFR-11 response time (AC-164, AC-165) | TEST-164 on the release image: highest p95 48.3 ms. TEST-165 on `kithub-00014-7sm`: highest p95 64.9 ms, counts unchanged. Target 2,000 ms (#133) | Done |
| 12 | Final release: items 7 to 10 on the `v1.0.0` revision | Health, ready, both roles and one request journey on `<revision>` | Open: after the final release PR is merged |

## 4. Notes

- **Production data.** Request #4 stays overdue on purpose for UAT3-05, UAT3-06 and UAT3-09. Request #18 was left untouched until its pickup window ended; it expired on 8 Dec 2026, 15:23, as UAT3-03 records. No check in this list changes #4.
- **Evidence form.** The evidence takes two forms:
  - The UAT3-01 to UAT3-04 and UAT3-10 rows and the Lab 6 re-tests cite the request numbers, texts and times seen on the deployed service, not screenshots; UAT3-10 also cites Deploy demo run 48031236169. UAT3-02 step 4 (the rejected request) has its outcome in text only.
  - The UAT3-05 to UAT3-09 rows cite the numbered screenshots UAT3-E01 to UAT3-E31 of Teerakarn Noiruksa's run, kept in the team's evidence folder (`01-UAT3-05-s1-overdue-page.jpg` is UAT3-E01).
- **Final release content.** Between `4006f4e` and the final release, `staging` gets docs only (UAT pack, results, this checklist). If any app code changes, the suites of items 4 to 6 run again on that commit and the counts here are updated.
- **No secrets.** No password, connection string or `DATABASE_URL` appears in this file. Test accounts are shared through the private course channel only.
