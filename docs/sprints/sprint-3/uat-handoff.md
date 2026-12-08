# KitHub Sprint 3 UAT Handoff (release candidate `v1.0.0-rc1`)

| Field | Value |
| --- | --- |
| Product | KitHub, a web-based inventory and borrowing system (Theme 2, Inventory and Borrowing System) |
| Course | CPE 334, Final Delivery: independent acceptance of the final product |
| Version | 1.2 |
| Date | 2026-12-04 |
| Product Team | Section 1, TH-037 "FREE ROBUX": Teerakarn Noiruksa (67070501062), Methipat Mansap (67070501071) |
| Testers | Methipat Mansap (F-10, F-12 cases), Teerakarn Noiruksa (F-11, F-13, F-14 cases), SR03-D6; Lab 6 re-test list by Methipat Mansap. Partner team TH-051 "string a, b" (LECTRA) was planned as an extra independent re-test and is not booked before the 8 Dec 2026 delivery |
| Cases | [uat-cases.md](uat-cases.md): UAT3-01 to UAT3-10 and the Lab 6 re-test list (section 5) |

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-02 | Methipat Mansap | First version (AC-171 preparation, #112): release under test, accounts, data rules, deploy notice and how to report findings. The commit, revision and digest of section 1 are filled in when `v1.0.0-rc1` is deployed |
| 1.1 | 2026-12-04 | Methipat Mansap | Section 1: the deployed build of `v1.0.0-rc1` (commit, Deploy demo run, revision, image digest). Section 3: the other loans of `borrower2` and when each becomes overdue (Request #2 has been overdue since 4 Dec, 00:32), from Teerakarn Noiruksa's UAT3-05 run; Request #18 held for UAT3-03 until 8 Dec 2026, 15:23 (review of #134) |
| 1.2 | 2026-12-05 | Methipat Mansap | Testers and section 6: the Lab 6 re-test list runs inside the team; the LECTRA re-test is not booked before the 8 Dec 2026 delivery |

## 1. Release under test

| Item | Value |
| --- | --- |
| Application URL | <https://kithub-itgltxbgxa-as.a.run.app> |
| Accepted-for-test scope | Sprint 1 to 3 contracts: F-01 to F-14 and SR-03; the Sprint 3 features are F-10 reservation and expiry, F-11 overdue status and limits, F-12 search and filter, F-13 history views, F-14 inventory report |
| Version under test | Tag `v1.0.0-rc1` on `main` |
| Deployed build | Commit `4006f4eacd4288cd2201af35e352883109e9230f` (merge of PR #132, deployed 3 Dec 2026), Deploy demo run [47096431860](https://github.com/RBKarnz/CPE334_KitHub/actions/runs/47096431860), Cloud Run revision `kithub-00014-7sm` (100% of traffic), image digest `sha256:64d79e7a9fdeac4b569c1be22f36feb62f3a151a6b53b97f81e7c1dae48591f8` |
| Out of scope (not defects) | Self-registration, password reset, a user list, rate limiting of sign-in, holidays in the due date or pickup window (D-21, D-22: Monday to Friday only), several users load testing. A request stays Pending when no unit is free (D-17) |

## 2. Accounts

Passwords are sent privately by direct message, by the student who prepares the session, to each tester. They are never written in this file, an Issue, a chat group or a screenshot.

| Username | Display name | Role | Used in |
| --- | --- | --- | --- |
| `borrower1` | Borrower One | Borrower | UAT3-01 to UAT3-04, UAT3-06, UAT3-10; Lab 6 re-tests |
| `borrower2` | Borrower Two | Borrower | UAT3-05, UAT3-06, UAT3-09 |
| `custodian1` | Custodian One | Custodian | Every case with a Custodian step |
| `custodian2` | Custodian Two | Custodian | Lab 6 UAT-04 re-test (second window) |

## 3. Data setup, reset and cleanup

| Item | Value |
| --- | --- |
| Data | Synthetic seed: 6 categories, 9 item types, 38 units, plus the records of Labs 5 to 7 and the Sprint 2 post-deploy checks. The database is shared, so it is not fresh |
| Kept on purpose | **Request #4** (`borrower2`) is checked out and overdue since 24 Nov 2026. It is the live example of the overdue list and of the overdue block (BR-15) used by UAT3-05 and UAT3-06. **Do not return it.** While it is overdue, `borrower2` cannot create requests; that is expected |
| Also on loan | `borrower2` also holds the loans below. #2, #3 and #5 were checked out before the 17:00 due rule, so their due times are not 17:00: Request #2 (ESP32 DevKitC, KH-ESP-0001), due 4 Dec 2026, 00:32, so overdue from then; Request #3 (HC-SR04 ultrasonic sensor, KH-SR04-0001), due 4 Dec 2026, 20:12; Request #5 (HC-SR04 ultrasonic sensor, KH-SR04-0002), due 8 Dec 2026, 22:07; Request #6 (HC-SR04 ultrasonic sensor, KH-SR04-0004), due 11 Dec 2026, 17:00. Each one joins the Overdue page once its due time passes, so the page and the Overdue count in Reports can have more rows than #4. Do not return them either |
| Held for UAT3-03 | **Request #18** (`borrower1`, HC-SR04 ultrasonic sensor × 1) was approved on 4 Dec 2026, 15:23 and must not be checked out or cancelled: it expires by itself at 8 Dec 2026, 15:23 (UAT3-03 step 0). Until then it reserves one HC-SR04 unit, `borrower1` holds 2 units (with Request #1), and UAT3-02 cannot run, because `borrower1` has an open HC-SR04 request. Run UAT3-02 after #18 has expired |
| Counts at handoff | Read and written here by the team on the day UAT starts, as `custodian1`: ESP32 DevKitC `<n>`, Digital multimeter `<n>`, HC-SR04 ultrasonic sensor `<n>`, Oscilloscope 0 |
| Reset | None. Units and history cannot be deleted (BR-16), so the database is not reset between rounds |
| Cleanup | Cancel your own Pending or Approved requests at the end of a session (UAT3-02 and UAT3-06 already do). Return what you checked out (UAT3-01 does) |
| Expiry case | UAT3-03 needs a request approved two business days before its check. Its step 0 is done at the start of the first session; the case is finished in the next session |
| Low data | If a precondition count is not met, mark the case BLOCKED and message us; we name another item type |
| Order | [uat-cases.md section 2](uat-cases.md#2-case-index-and-run-order) |

## 4. Changes during testing

We do not deploy while you test. Tell us by Discord direct message when you start and finish a session. A deploy that could affect testing is announced there at least 2 hours before, with the new commit and revision; after it we send the cases to re-run. UAT3-10 needs one redeploy between two sessions, which we announce the same way.

## 5. Reporting findings

Open an Issue at <https://github.com/RBKarnz/CPE334_KitHub/issues> titled `[UAT] <short summary>` with the text below, add the label `uat-finding`, and send the link by Discord direct message. We reply to each Issue with a classification (accepted defect, duplicate, not a defect, enhancement) and the reason.

```markdown
Reporter: <name, team>
Date and time (ICT): <...>
Tested version: v1.0.0-rc1, <commit>, <revision>, https://kithub-itgltxbgxa-as.a.run.app
Linked case / requirement: <UAT3-0x step n, or Lab 6 UAT-0x step n> / <AC-xxx>
Preconditions and data: <account and role, request numbers>

Steps to reproduce:
1. ...

Expected result: ...
Actual result: ...

Severity: <High | Medium | Low>, because <user impact>
Evidence: <screenshot with the time and URL visible; no password>
```

| Severity (SR-03 3.7) | Meaning for the user | What we do before `v1.0.0` |
| --- | --- | --- |
| High | A rule or access check is wrong, private data leaks, or data is lost | Fixed, with a regression test numbered after the AC's test (for example TEST-133b) |
| Medium | A wrong result, but the user has a workaround | Fixed, with a regression test |
| Low | Wording or layout | Fixed, or listed as a known limitation in the final report |

The Lab 6 severities map as Critical → High, Major → High or Medium, Minor → Low.

## 6. What we send each tester before a session

1. The account passwords for the roles of their cases (direct message only).
2. The filled section 1 of this file (commit, revision, digest) and the counts of section 3.
3. The cases to run: Methipat Mansap UAT3-01 to UAT3-04 and UAT3-10; Teerakarn Noiruksa UAT3-05 to UAT3-09; Methipat Mansap the Lab 6 re-test list. LECTRA, if booked later: every UAT3 case and the Lab 6 re-test list.
