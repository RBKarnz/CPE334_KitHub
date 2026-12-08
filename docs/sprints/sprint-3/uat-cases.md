# KitHub Sprint 3 UAT Cases (release candidate `v1.0.0-rc1`)

| Field | Value |
| --- | --- |
| Product | KitHub, a web-based inventory and borrowing system |
| Course | CPE 334, Final Delivery: independent acceptance of the final product |
| Version | 1.5 |
| Date | 2026-12-02 |
| Authors | Methipat Mansap (67070501071), Teerakarn Noiruksa (67070501062), Section 1, team TH-037 "FREE ROBUX" |
| Testers | Inside the team, by the student who did not build the feature (SR03-D6, plan v1.10): Methipat Mansap runs the F-10 and F-12 cases; Teerakarn Noiruksa runs the F-11, F-13 and F-14 cases. The Lab 6 cases of section 5 are re-run inside the team. Partner team TH-051 "string a, b" (LECTRA) was planned as an extra independent re-test; it is not booked before the 8 Dec 2026 delivery |
| Scope | Sprint 3 contracts: [F-10](F-10-reservation-expiry.md), [F-11](F-11-overdue-limits.md), [F-12](F-12-search-filter.md), [F-13](F-13-history-views.md), [F-14](F-14-inventory-report.md), [SR-03](SR-03-hardening.md) 3.7; AC IDs from [features.md](../../features.md) section 6 |
| Handoff | [uat-handoff.md](uat-handoff.md): URL, version under test, accounts, data rules and how to report findings |
| Format | The columns and rules of the Lab 6 cases ([`docs/labs/lab-06/uat-cases.md`](../../labs/lab-06/uat-cases.md)), which stay unchanged as the Lab 6 record |

## Revision history

| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-02 | Methipat Mansap | First version (AC-171 preparation, #112): cases UAT3-01 to UAT3-10, one or more per Sprint 3 AC group; re-test list of the Lab 6 cases; recording template. Expected texts are taken from the contracts; they are checked against the release candidate before UAT starts (section 1) |
| 1.1 | 2026-12-04 | Methipat Mansap | UAT3-09 step 6 lists `borrower2`'s other overdue requests too (review of #134). Two corrections from Teerakarn Noiruksa's run of 4 Dec on `v1.0.0-rc1` (`4006f4e`, `kithub-00014-7sm`), where the expected text did not fit the shared data (not defects): UAT3-05 steps 1 and 4 allow the due time stored on loans checked out before the 17:00 rule (Request #4: "Due 24 Nov 2026, 01:42 · Overdue") and other overdue requests of `borrower2` on the page; UAT3-06 steps 2 and 3 use item types `borrower1` has no open request for, each line within its per-request limit; UAT3-02 uses HC-SR04 ultrasonic sensor instead of Digital multimeter, whose per-request limit of 1 cannot reserve its 2 available units (found in Methipat Mansap's run of 4 Dec, before any record was made). Results already recorded with the inputs used stay valid |
| 1.2 | 2026-12-04 | Teerakarn Noiruksa | Section 6: results of UAT3-05 to UAT3-09 on `v1.0.0-rc1` (`4006f4e`, `kithub-00014-7sm`), all PASS, with evidence IDs UAT3-E01 to UAT3-E31 |
| 1.3 | 2026-12-04 | Methipat Mansap | Section 6: results of UAT3-01, UAT3-02 and UAT3-04 on `v1.0.0-rc1`, `4006f4e`, `kithub-00014-7sm`, all PASS. UAT3-02 ran on v1.1 of the case (HC-SR04). UAT3-03 step 0 is done (E = 18, W = 8 Dec 2026, 15:23, H = 2); its row is filled when the case finishes |
| 1.4 | 2026-12-05 | Methipat Mansap | Section 6: Lab 6 re-test results (UAT-01 to UAT-06) on `v1.0.0-rc1`, `4006f4e`, `kithub-00014-7sm`, all PASS, with `borrower1` for R, S and T and DHT22 for S. Header: the Lab 6 re-tests run inside the team; the LECTRA re-test is not booked before the 8 Dec 2026 delivery |
| 1.5 | 2026-12-08 | Methipat Mansap | Section 6: results of UAT3-03 (expiry of Request #18 at 8 Dec 2026, 15:23) and UAT3-10 (after the same-image redeploy to `kithub-00015-wwd`), both PASS. All ten Sprint 3 cases are now run |

## 1. How to use these cases

- Run the cases on the URL and version named in [uat-handoff.md](uat-handoff.md). Every expected result can be checked on screen or in a JSON response; no explanation from us is needed.
- Use desktop Chrome. Times are Asia/Bangkok (ICT) and look like "6 Nov 2026, 14:30". The first page load can take up to 30 s while Cloud Run starts.
- `<URL>` below means `https://kithub-itgltxbgxa-as.a.run.app`.
- The database is shared and not fresh. Request numbers come from the success messages: write them down when a step asks you to (P, Q, A, B, E, …). Available counts are read before and after, never assumed.
- Passwords come through a private message. Never type them into a report, an Issue or a screenshot.
- Record what you actually see, with the template in section 6. A step that cannot be run is **BLOCKED** with the reason, not a pass.
- Before UAT starts, the team runs every case once on the candidate (dry run) and corrects any expected text that the merged contract changed. A correction gets a version row here; the tester never "fixes" an expected result during a run.

## 2. Case index and run order

| ID | Category | Feature and acceptance criteria | Tester (SR03-D6) | Depends on | Units it uses |
| --- | --- | --- | --- | --- | --- |
| UAT3-01 | **Normal domain journey** | F-12 AC-148; F-10 AC-124, AC-131; F-13 AC-156; F-14 AC-163 | Methipat Mansap | none | 1 ESP32 DevKitC |
| UAT3-02 | Business rule: reservation | F-10 AC-124, AC-125, AC-126 (BR-01, BR-13) | Methipat Mansap | none | all Digital multimeter units reserved, then released |
| UAT3-03 | State: expiry after 48 business hours | F-10 AC-123, AC-127, AC-128, AC-131 (FR-15, BR-13, D-22, D-23) | Methipat Mansap | request E approved at least two business days before | 1 HC-SR04 ultrasonic sensor (reserved, then released) |
| UAT3-04 | Search and filter | F-12 AC-142 to AC-149 (FR-06) | Methipat Mansap | none | none |
| UAT3-05 | **Normal journey**: overdue list | F-11 AC-132, AC-133, AC-140 (FR-22) | Teerakarn Noiruksa | the overdue Request #4 (section 3 of the handoff) | none |
| UAT3-06 | **Business rule / boundary**: overdue block and 5-unit limit | F-11 AC-134, AC-136, AC-141 (BR-14, BR-15) | Teerakarn Noiruksa | Request #4 still overdue | none (creates request L) |
| UAT3-07 | **State / history** | F-13 AC-152, AC-153, AC-155, AC-156, AC-157 (FR-27, FR-28, BR-16) | Teerakarn Noiruksa | P from UAT3-01 | none |
| UAT3-08 | Inventory report | F-14 AC-158, AC-160, AC-163 (FR-29) | Teerakarn Noiruksa | none | none |
| UAT3-09 | **Forbidden role / ownership** | F-11 AC-133, AC-140; F-13 AC-151, AC-154, AC-157; F-14 AC-162; SR-03 AC-166 to AC-168 (NFR-01, NFR-02, BR-05) | Teerakarn Noiruksa | P from UAT3-01 | none |
| UAT3-10 | Persistence after a redeploy | NFR-06 on the Sprint 3 data | Methipat Mansap | P from UAT3-01; a redeploy between the first and the second session | none |

Run order: **UAT3-04, UAT3-01, UAT3-02, UAT3-05, UAT3-06, UAT3-07, UAT3-08, UAT3-09, UAT3-03, UAT3-10**. UAT3-03 needs a request approved two business days earlier, so its preparation (step 0) is done at the start of the first session and the case is finished in a later one. One tester drives at a time so that requests do not collide.

The four Lab 6 categories are covered: normal journey (UAT3-01, UAT3-05), business rule (UAT3-02, UAT3-06), forbidden role and ownership (UAT3-09), state, history and persistence (UAT3-03, UAT3-07, UAT3-10).

## 3. Cases

### UAT3-01 Normal journey: search, request, approve with a pickup deadline, check out, return, history

| Field | Value |
| --- | --- |
| Reference | F-12 AC-148; F-10 AC-124, AC-131; F-13 AC-156; F-14 AC-163 (FR-06, FR-15, FR-17, FR-20, FR-28, FR-29) |
| Purpose | The whole Sprint 3 borrowing cycle works end to end and each new screen shows its part |
| Roles | Borrower (`borrower1`), Custodian (`custodian1`) |
| Preconditions | ESP32 DevKitC shows at least 1 available; `borrower1` has no open ESP32 DevKitC request and no request marked "Overdue" |
| Synthetic inputs | Search text `esp`; item type "ESP32 DevKitC", quantity 1, loan length 3 days |

| Step | Action | Expected result |
| --- | --- | --- |
| 1 | Sign in as `borrower1`; on Catalog type `esp` in "Search item types" | Only item types whose name contains "esp" (any case) are listed, grouped by category; ESP32 DevKitC shows "N available". Write down N |
| 2 | Open ESP32 DevKitC, press **Request**; quantity 1, loan length 3; **Submit** | "Request #P submitted." Write down P. The request is Pending |
| 3 | Sign out; sign in as `custodian1`; open All requests, then #P; press **Approve** and confirm | "Request #P approved."; under the Approved badge "Pick up by D", where D is 48 hours after the approval counted on Monday to Friday (for example approved Fri 4 Dec 15:00 → "Pick up by 8 Dec 2026, 15:00") |
| 4 | Open Catalog | ESP32 DevKitC shows N − 1 available: the approved request reserves its unit |
| 5 | Open Ready for checkout, press **Check out** on #P, choose a unit; write its asset tag down as U; confirm | "Request #P checked out: U, due …"; the "Pick up by" line is gone; Catalog still shows N − 1 |
| 6 | Open #P, press **Return all**, condition Good, confirm | "Request #P returned: 1 good."; Catalog shows N again |
| 7 | Open Reports | The ESP32 DevKitC row counts U as Available again; "Generated …" shows the current time |
| 8 | Sign out; sign in as `borrower1`; open **History** | "My history" lists these entries of "Request #P", newest first: "Request created", "Approved", "Checked out", "U (ESP32 DevKitC) lent", "U (ESP32 DevKitC) returned, good", "All units returned" (entries written at the same moment may appear in either order). By is "You" for the creation and "A Custodian" for the others |

### UAT3-02 Business rule: approved requests reserve units

| Field | Value |
| --- | --- |
| Reference | F-10 AC-124, AC-125, AC-126 (BR-01, BR-13, F10-D2, F10-D5) |
| Purpose | Units of an approved request cannot be requested or approved for someone else; cancelling releases them |
| Roles | Borrower (`borrower1`), Custodian (`custodian1`) |
| Preconditions | HC-SR04 ultrasonic sensor shows M available, and M fits in one request: M is at most its per-request limit (4, the Quantity list on New request), and the H units `borrower1` already holds plus M is at most 5. `borrower1` has no open HC-SR04 request |
| Synthetic inputs | Item type "HC-SR04 ultrasonic sensor" (Sensors and modules, at most 14 days) |

| Step | Action | Expected result |
| --- | --- | --- |
| 1 | As `borrower1`, request HC-SR04 ultrasonic sensor × M, loan length 3 | "Request #A submitted." Write down A |
| 2 | As `custodian1`, approve #A | "Request #A approved."; "Pick up by …" |
| 3 | Open Catalog | HC-SR04 ultrasonic sensor: "None available" |
| 4 | As `borrower1`, open New request and try HC-SR04 ultrasonic sensor × 1 | The item type cannot be requested: it shows 0 available, or Submit gives an alert ("HC-SR04 ultrasonic sensor has no available units.", or the open-request rule naming #A). Nothing is created |
| 5 | As `borrower1`, open #A and press **Cancel request**, confirm | "Request #A cancelled." |
| 6 | Open Catalog | HC-SR04 ultrasonic sensor shows M available again |

### UAT3-03 Expiry: an approved request not picked up within 48 business hours

| Field | Value |
| --- | --- |
| Reference | F-10 AC-123, AC-127, AC-128, AC-131 (FR-15, BR-13, D-22, D-23) |
| Purpose | An approved request whose window has ended reads as Expired with one System entry, and its unit is free again |
| Roles | Borrower (`borrower1`), Custodian (`custodian1`) |
| Preconditions | Step 0 done at least 48 hours on Monday to Friday before step 1 |
| Synthetic inputs | Item type "HC-SR04 ultrasonic sensor", quantity 1, loan length 7 |

| Step | Action | Expected result |
| --- | --- | --- |
| 0 | First session: as `borrower1`, request HC-SR04 ultrasonic sensor × 1; as `custodian1`, approve it. Write down E, the "Pick up by" time W and the HC-SR04 count H after the approval. Do not check it out | "Request #E approved."; "Pick up by W" |
| 1 | After W: sign in as `borrower1`, open My requests | #E shows the **Expired** badge and "Not picked up by W" |
| 2 | Open #E | Expired; "Not picked up by W"; no Cancel button |
| 3 | Sign out; sign in as `custodian1`; open #E | The History table has exactly one expiry entry: time W, By "System", "Request APPROVED → EXPIRED" (the history table of the request detail, F-10 4.3). Reload the page: still one |
| 4 | Open Ready for checkout | #E is not listed |
| 5 | Open Catalog | HC-SR04 ultrasonic sensor shows H + 1 (the reservation is released), unless other activity changed it; compare with Reports |

### UAT3-04 Search and filter the catalog

| Field | Value |
| --- | --- |
| Reference | F-12 AC-142 to AC-149 (FR-06, F12-D1, F12-D6, F12-D8) |
| Purpose | Search, category and "Available only" narrow the catalog together, survive a reload and can be cleared |
| Role | Borrower (`borrower1`) |
| Preconditions | Oscilloscope shows "None available" (its only unit is in maintenance) |
| Synthetic inputs | Search texts `ARDUINO`, `sensor`, `%`, `zzz`; category "Sensors and modules"; the URL `<URL>/catalog?category=abc` |

| Step | Action | Expected result |
| --- | --- | --- |
| 1 | Type `ARDUINO` in "Search item types" | Only Arduino Uno R3 (case is ignored) |
| 2 | Clear the box; choose Category "Sensors and modules"; type `sensor` | HC-SR04 ultrasonic sensor and DHT22 temperature and humidity sensor only, under "Sensors and modules" |
| 3 | Reload the page | The same two results; the box still says `sensor` and the category is still selected; the address bar has `q=sensor&category=…` |
| 4 | Clear the box and the category; tick **Available only** | Oscilloscope is not listed; every listed item type shows at least "1 available" |
| 5 | Type `%` | "No item types match these filters." with **Clear filters** (`%` is matched as a character, not as "anything") |
| 6 | Type `zzz`, then press **Clear filters** | The box is empty, "All categories" is selected, "Available only" is unticked, the URL is `/catalog`, and the full catalog is back |
| 7 | Open `<URL>/catalog?category=abc` | The full catalog; the Category control shows "All categories" (an invalid value is ignored) |
| 8 | Filter `esp`, press **Request** on ESP32 DevKitC, then leave the form without submitting | The request form opens with ESP32 DevKitC: a filtered item type can still be requested |

### UAT3-05 Overdue requests: marker and Custodian list

| Field | Value |
| --- | --- |
| Reference | F-11 AC-132, AC-133, AC-140 (FR-22, F11-D8, F11-D9) |
| Purpose | A request past its due date is marked "Overdue" for both roles and listed on the Custodian Overdue page |
| Roles | Borrower (`borrower2`), Custodian (`custodian1`) |
| Preconditions | Request #4 of `borrower2` is checked out and past its due date (handoff section 3). Other loans of `borrower2` may be past due too and are listed as well |
| Synthetic inputs | Request #4 |

| Step | Action | Expected result |
| --- | --- | --- |
| 1 | Sign in as `custodian1`; press **Overdue** in the navigation bar | Page "Overdue": a row for #4 with "Borrower Two (borrower2)", each unit not returned as asset tag and item type, its due date, and "n days overdue" (n whole days since the due date; "1 day overdue" for one; on the due day itself "Overdue since <time> today"). Other overdue requests of `borrower2` (handoff section 3) may be listed too |
| 2 | Check the order of the rows | Earliest due date first |
| 3 | Open All requests | #4 shows **Checked out** and an **Overdue** marker; requests that are not overdue have no marker |
| 4 | Open #4 | The due line reads "Due <date>, <time> · Overdue". Loans checked out from Lab 7 on are due at 17:00; Request #4 was checked out before that rule, so it reads "Due 24 Nov 2026, 01:42 · Overdue" |
| 5 | Sign out; sign in as `borrower2`; open My requests, then #4 | The same Overdue marker and due line; the navigation bar has no Overdue link |

### UAT3-06 Overdue block and the 5-unit limit

| Field | Value |
| --- | --- |
| Reference | F-11 AC-134, AC-136, AC-141 (BR-14, BR-15, D-20, F11-D4, F11-D5) |
| Purpose | An overdue Borrower cannot request; a Borrower can hold at most 5 units; the form keeps what was entered |
| Roles | Borrower (`borrower2`), Borrower (`borrower1`) |
| Preconditions | Request #4 of `borrower2` is overdue; `borrower1` holds H units (Checked out plus Pending and Approved quantities on My requests), H ≤ 3, and has no overdue request. Write down two or more item types that `borrower1` has no open (Pending, Approved or Checked out) request for, and the most each allows per request (the Quantity list on New request) |
| Synthetic inputs | `borrower2`: USB-A to USB-B cable × 1. `borrower1`: lines of those item types, 6 − H units in total, each line within its item type's per-request limit (for example with H = 1: Transistor kit × 3 and DHT22 temperature and humidity sensor × 2) |

| Step | Action | Expected result |
| --- | --- | --- |
| 1 | As `borrower2`, New request: USB-A to USB-B cable × 1, loan length 3, **Submit** | Alert "You cannot make a new request while Request #4 is overdue. Return every unit of it first."; the line and loan length stay as entered; nothing in My requests |
| 2 | As `borrower1`, New request: the lines above, 6 − H units in total, **Submit** | Alert "You can hold at most 5 units. You hold H and asked for 6 − H." (the two numbers); the form keeps the lines |
| 3 | Lower one quantity so the total is 5 − H, **Submit** | "Request #L submitted." (exactly 5 is allowed). Write down L |
| 4 | Cancel #L | "Request #L cancelled." |

### UAT3-07 History of a Borrower and of a unit

| Field | Value |
| --- | --- |
| Reference | F-13 AC-152, AC-153, AC-155, AC-156, AC-157 (FR-27, FR-28, BR-16, F13-D6, F13-D7) |
| Purpose | A Custodian sees a Borrower's history and a unit's loans and history, in order and in plain sentences |
| Role | Custodian (`custodian1`) |
| Preconditions | P and U from UAT3-01 |
| Synthetic inputs | Request P, unit U |

| Step | Action | Expected result |
| --- | --- | --- |
| 1 | Open `<URL>/history` | "Open a Borrower's history from one of their requests." with a link to All requests |
| 2 | Open #P and press the Borrower's name | "History of Borrower One (borrower1)"; the same entries as UAT3-01 step 8, with the actor's name in By ("Borrower One", "Custodian One") |
| 3 | On #P, press the asset tag U | The unit page: U, ESP32 DevKitC and its state badge (Available) |
| 4 | Read the Loans table | A row for Request #P with Borrower One, Checked out, Due, Returned and Condition "Good"; newest first |
| 5 | Read the History table | Newest first: "On loan → Available", "Available → On loan", and the entries of the loan ("U (ESP32 DevKitC) returned, good", "… lent"), each with time and By |
| 6 | Open Manage catalog, ESP32 DevKitC units, and press **History** on U | The same unit page |

### UAT3-08 Inventory report

| Field | Value |
| --- | --- |
| Reference | F-14 AC-158, AC-160, AC-163 (FR-29) |
| Purpose | The report's counts match the units and loans, and it refreshes |
| Role | Custodian (`custodian1`) |
| Preconditions | none |
| Synthetic inputs | Item type "Arduino Uno R3" |

| Step | Action | Expected result |
| --- | --- | --- |
| 1 | Open Reports | One row per item type with Available (unit state), On loan, Maintenance, Retired, Total units, Active loans, Overdue requests; a bold **Total** row; "Generated <time>" |
| 2 | Open Manage catalog, Arduino Uno R3 units; count the units per state | Equal to the Arduino Uno R3 row; Total units = the sum of the four states |
| 3 | Check the Total row against the Overdue page | Overdue requests in the Total row equals the number of rows on the Overdue page |
| 4 | Press **Refresh** | "Generated" shows the new time |

### UAT3-09 Forbidden role and another Borrower's data

| Field | Value |
| --- | --- |
| Reference | F-11 AC-133, AC-140; F-13 AC-151, AC-154, AC-157; F-14 AC-162; SR-03 AC-166 to AC-168 (NFR-01, NFR-02, BR-05) |
| Purpose | The new Sprint 3 pages and endpoints refuse a signed-out user, the wrong role and another Borrower, and leak nothing |
| Roles | none, Borrower (`borrower2`), Borrower (`borrower1`) |
| Preconditions | P from UAT3-01 belongs to `borrower1`; U is its unit; write down U's unit number X from the address of the unit page in UAT3-07 step 3 |
| Synthetic inputs | P, X |

| Step | Action | Expected result |
| --- | --- | --- |
| 1 | Signed out, open `<URL>/api/history` and `<URL>/api/requests?overdue=true` | Each: JSON with `"code": "UNAUTHENTICATED"` (401); no data |
| 2 | Sign in as `borrower2`; open `<URL>/overdue`, `<URL>/reports/inventory`, `<URL>/units/X/history` | Each: the Forbidden page "You do not have permission to do this." |
| 3 | Open `<URL>/api/reports/inventory` and `<URL>/api/units/X/history` | Each: JSON 403 with `"code": "FORBIDDEN"` |
| 4 | Open `<URL>/api/history?borrowerId=3` | JSON 400 with `"code": "VALIDATION_FAILED"` naming `borrowerId`; no entry |
| 5 | Open **History** | Only `borrower2`'s own requests; Request #P does not appear |
| 6 | Open `<URL>/api/requests?overdue=true` | Only `borrower2`'s own overdue requests (#4, and any other of handoff section 3 whose due time has passed); no request of `borrower1` |
| 7 | Open `<URL>/requests/P` | "Request not found."; nothing of P is shown |

### UAT3-10 The Sprint 3 data is still there after a redeploy

| Field | Value |
| --- | --- |
| Reference | NFR-06 (data survives restart and redeploy), on the Sprint 3 records |
| Purpose | Reservations, history and overdue status do not depend on the running revision |
| Roles | Borrower (`borrower1`), Custodian (`custodian1`) |
| Preconditions | UAT3-01 done in an earlier session; at least one deploy since then (the handoff announces it) |
| Synthetic inputs | P, U |

| Step | Action | Expected result |
| --- | --- | --- |
| 1 | Record the revision now running (handoff section 1 or the announcement) | A revision newer than the one of UAT3-01 |
| 2 | As `borrower1`, open History | The entries of #P from UAT3-01 step 8, unchanged |
| 3 | As `custodian1`, open the unit page of U and the Overdue page | U's loan of #P and its history are unchanged; #4 is still listed |

## 4. Coverage of the Sprint 3 AC groups

| AC group | Cases |
| --- | --- |
| F-10 reservation and expiry, AC-122 to AC-131 | UAT3-01, UAT3-02, UAT3-03 (AC-122 window rule through the "Pick up by" time; AC-129, AC-130 concurrency are covered by automated tests only) |
| F-11 overdue and limits, AC-132 to AC-141 | UAT3-05, UAT3-06, UAT3-09 (AC-139 concurrency: automated tests only) |
| F-12 search and filter, AC-142 to AC-149 | UAT3-01, UAT3-04 |
| F-13 history views, AC-150 to AC-157 | UAT3-01, UAT3-07, UAT3-09, UAT3-10 |
| F-14 inventory report, AC-158 to AC-163 | UAT3-01, UAT3-08, UAT3-09 |
| SR-03 access, AC-166 to AC-168 | UAT3-09 |

## 5. Lab 6 cases to re-test on `v1.0.0-rc1`

The Lab 6 cases ([`docs/labs/lab-06/uat-cases.md`](../../labs/lab-06/uat-cases.md)) were written for `v0.1.0`. They are re-run as written, with the differences below, which come from Sprint 2 and Sprint 3 changes that the testers should expect. A difference listed here is not a finding; anything else that differs is.

| Lab 6 case | Re-test | What changed since `v0.1.0` and what to expect instead |
| --- | --- | --- |
| UAT-06 Sign-in rejection and sign-out | As written | Nothing changed |
| UAT-01 Normal journey | With changes | Step 3: **Request** opens the request form (F-04); choose quantity 1 and a loan length, then **Submit**. Step 6: the Custodian lands on **Ready for checkout** (F-07), which lists only Approved requests: first open All requests, open #R and **Approve** it (F-06); "Pick up by …" appears (F-10). Step 10: the count drops by one already at approval (reservation, F-10), not at checkout. Step 11: the due date is 17:00 on a business day after the loan length (D-21, #71), not checkout time + 14 days |
| UAT-02 Business rules | As written, with the request form | Step 2 and 3 go through the request form. The duplicate alert text is unchanged. `borrower2` must not be overdue (Request #4 blocks `borrower2`, UAT3-06), so run it as `borrower1` |
| UAT-03 Forbidden role and ownership | With changes | Step 2: `<URL>/pending` is now **Ready for checkout**; the Forbidden page is the same. Step 7: the checkout call is still `403`. Step 9: the create body needs `loanDays` (F-04), but a Custodian still gets `403` before the body is checked. Use requests of `borrower1` for R and S if `borrower2` is blocked |
| UAT-04 One checkout only, state kept | With changes | S must be **approved** first (F-07 checks out only Approved requests). Step 3: the second Custodian's dialog shows "Request #S cannot be checked out because it is CHECKED_OUT, not APPROVED." Step 7 (persistence) is the same and is also covered by UAT3-10 |
| UAT-05 Instruments have a 3-day loan | With changes | The Borrower chooses the loan length in the form: at most 3 days for Instruments (a longer one shows "At most 3 days" and Submit is disabled). The due date is 17:00 ICT on a business day (D-21, #71), not checkout time + 3 days: it must equal the due-date preview in the checkout dialog |

## 6. Recording template

One row per case run. Write what the screen showed, not the expected text. A Sprint 3 finding is classified with the SR-03 3.7 severities: **High** (a rule or access is wrong, or data is lost), **Medium** (a wrong result with a workaround), **Low** (wording or layout).

| Case ID | Tester | Date and time (ICT) | Tested version (tag, commit, revision) | Inputs used (P, U, N, M, A, E, W, H, L, X) | Actual result | Result (PASS / FAIL / BLOCKED) | Evidence ID | Issue |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UAT3-04 | Methipat Mansap | 4 Dec 2026, 15:15 to 15:17 | `v1.0.0-rc1`, `4006f4e`, `kithub-00014-7sm` | none (Oscilloscope "None available" before step 1) | Step 1 `ARDUINO`: only Arduino Uno R3 (5 available). Step 2: only DHT22 temperature and humidity sensor (6) and HC-SR04 ultrasonic sensor (3), under "Sensors and modules". Step 3, after reload: the same two, box `sensor`, category selected, URL `/catalog?q=sensor&category=3`. Step 4 (`/catalog?available=1`): 8 item types, no Oscilloscope, each at least 2 available. Step 5 `%`: "No item types match these filters." with Clear filters. Step 6 `zzz`, then Clear filters: box empty, "All categories", Available only unticked, URL `/catalog`, all 9 item types. Step 7 `/catalog?category=abc`: all 9, "All categories". Step 8: `esp`, Request on ESP32 DevKitC opens New request with ESP32 DevKitC selected; left without submitting | PASS | No screenshot kept; nothing was written (`borrower1`'s open requests: only #1, before and after) | None |
| UAT3-01 | Methipat Mansap | 4 Dec 2026, 15:11 to 15:15 | `v1.0.0-rc1`, `4006f4e`, `kithub-00014-7sm` | N = 3, P = 16, U = KH-ESP-0003 (unit 8) | Step 1 `esp`: only ESP32 DevKitC, "3 available", under "Microcontroller boards". Step 2: "Request #16 submitted.", Pending. Step 3: "Request #16 approved.", "Pick up by 8 Dec 2026, 15:12" (approved Fri 4 Dec 15:12). Step 4: ESP32 DevKitC "2 available". Step 5: "Request #16 checked out: KH-ESP-0003, due 7 Dec 2026, 17:00"; no "Pick up by" line; Catalog 2. Step 6: "Request #16 returned: 1 good."; Catalog 3. Step 7: Reports ESP32 DevKitC Available 3, On loan 1 (Request #2 of `borrower2`), "Generated 4 Dec 2026, 15:13". Step 8 (`borrower1`): "My history" lists for #16, newest first, "All units returned", "KH-ESP-0003 returned, good", "KH-ESP-0003 (ESP32 DevKitC) lent", "Checked out", "Approved" (By "A Custodian") and "Request created" (By "You"); "Custodian One" does not appear | PASS | Request #16 detail history and unit 8 history (records on the deployed service). No screenshot kept | None |
| UAT3-02 | Methipat Mansap | 4 Dec 2026, 15:17 to 15:22 | `v1.0.0-rc1`, `4006f4e`, `kithub-00014-7sm` | M = 3 (HC-SR04 ultrasonic sensor, v1.1 of the case), H = 1 before step 1, A = 17 | Step 1: "Request #17 submitted." (HC-SR04 × 3, 3 days). Step 2: "Request #17 approved.", "Pick up by 8 Dec 2026, 15:18". Step 3: HC-SR04 "None available". Step 4: New request shows "0 available"; Submit gives "You already have an open request for HC-SR04 ultrasonic sensor (Request #17)."; `borrower1` has 12 requests before and after, nothing created. Step 5: "Request #17 cancelled." Step 6: HC-SR04 "3 available" | PASS | Request #17 detail (Cancelled, approved 15:18); afterwards: `borrower1`'s request list, 12 before and after step 4. No screenshot kept | None. v1.1 of the case: Digital multimeter (limit 1 per request) could not reserve its 2 units |
| UAT3-05 | Teerakarn Noiruksa | 4 Dec 2026, 03:00 to 03:11 | `v1.0.0-rc1`, `4006f4e`, `kithub-00014-7sm` | Request #4 | Overdue page: rows for #2 and #4 of Borrower Two (borrower2), earliest due first; #4 "KH-DMM-0001 Digital multimeter", due 24 Nov 2026, 01:42, "10 days overdue"; #2 "KH-ESP-0001 ESP32 DevKitC", due 4 Dec 2026, 00:32, "Overdue since 00:32 today". All requests: #2 and #4 Checked out with the Overdue marker, other requests without it. #4 as `custodian1` and as `borrower2`: "Due 24 Nov 2026, 01:42 · Overdue"; `borrower2` has no Overdue link | PASS | UAT3-E01 to E03, E07, E08 | None. The 01:42 due time and the row for #2 fit v1.1 of the case (loans from before the 17:00 rule) |
| UAT3-06 | Teerakarn Noiruksa | 4 Dec 2026, 03:11 to 03:36 | `v1.0.0-rc1`, `4006f4e`, `kithub-00014-7sm` | H = 1 (Request #1, USB-A to USB-B cable × 1, Pending); L = 15. Lines of step 2: Transistor kit × 3 and DHT22 × 2 | Step 1 (`borrower2`, USB cable × 1): "You cannot make a new request while Request #4 is overdue. Return every unit of it first.", form kept. Step 2: "You can hold at most 5 units. You hold 1 and asked for 5.", both lines kept. Step 3 (DHT22 lowered to 1): "Request #15 submitted." Step 4: "Request #15 cancelled." | PASS | UAT3-E09 to E14; afterwards: E29 (no request of `borrower2` after #6), E17 (only #15 for `borrower1`) | None. Inputs as in v1.1 of the case; USB cable × 5 cannot be entered (limit 4, and Request #1 is open for it, E11) |
| UAT3-07 | Teerakarn Noiruksa | 4 Dec 2026, 15:20 to 15:21 | `v1.0.0-rc1`, `4006f4e`, `kithub-00014-7sm` | P = 16, U = KH-ESP-0003 | `/history`: "Open a Borrower's history from one of their requests." with All requests. History of Borrower One (borrower1): #16 Request created, Approved, Checked out, "KH-ESP-0003 (ESP32 DevKitC) lent", "KH-ESP-0003 returned, good", All units returned, By "Borrower One" and "Custodian One". Unit page `/units/8/history`: KH-ESP-0003, ESP32 DevKitC, Available; Loans: Request #16, Borrower One, checked out 4 Dec 15:13, due 7 Dec 17:00, returned 15:13, Good; History newest first: On loan → Available, returned good, lent, Available → On loan. **History** from Manage catalog opens the same page | PASS | UAT3-E15 to E20 | None |
| UAT3-08 | Teerakarn Noiruksa | 4 Dec 2026, 03:05 to 03:06 | `v1.0.0-rc1`, `4006f4e`, `kithub-00014-7sm` | none | Report with one row per item type and a bold Total row: Available 32, On loan 5, Maintenance 1, Retired 1, Total units 39, Active loans 5, Overdue requests 2. Arduino Uno R3: 5 Available, 1 Retired, Total 6, the same as its units page. Overdue requests 2 = the 2 rows of the Overdue page. Refresh: "Generated" 03:05 → 03:06 | PASS | UAT3-E04 to E06, E01 | None |
| UAT3-09 | Teerakarn Noiruksa | 4 Dec 2026, 15:21 to 15:23 | `v1.0.0-rc1`, `4006f4e`, `kithub-00014-7sm` | P = 16, X = 8 | Signed out: `/api/history` and `/api/requests?overdue=true` 401 `UNAUTHENTICATED`, no data. As `borrower2`: `/overdue`, `/reports/inventory`, `/units/8/history` show Forbidden "You do not have permission to do this."; `/api/reports/inventory` and `/api/units/8/history` 403 `FORBIDDEN`; `/api/history?borrowerId=3` 400 `VALIDATION_FAILED`, field `query.borrowerId`, no entry; My history lists only #2 to #6, By "You" or "A Custodian", no #16; `/api/requests?overdue=true` lists #4 and #2, both `borrower2`'s; `/requests/16` shows "Request not found." | PASS | UAT3-E21 to E31; protected records: E16, E18 (#16 and unit 8, read just before; every rejected call is a read) | None |
| UAT3-03 | Methipat Mansap | 4 Dec 2026, 15:23 (step 0); 8 Dec 2026, 16:33 to 16:36 (steps 1 to 5) | `v1.0.0-rc1`, `4006f4e`, `kithub-00014-7sm` | E = 18 (HC-SR04 ultrasonic sensor × 1, 7 days), W = 8 Dec 2026, 15:23, H = 2 | Step 0: "Request #18 approved.", "Pick up by 8 Dec 2026, 15:23" (approved Fri 4 Dec 15:23). Step 1 (`borrower1`): My requests shows #18 "Expired", "Not picked up by 8 Dec 2026, 15:23". Step 2: #18 Expired, "Not picked up by 8 Dec 2026, 15:23", no Cancel button. Step 3 (`custodian1`): #18 History has one expiry entry, "8 Dec 2026, 15:23", By "System", "Request APPROVED → EXPIRED"; after a reload still one. Step 4: Ready for checkout "No approved requests.". Step 5: Catalog HC-SR04 ultrasonic sensor 3 available (H + 1); Reports Available 3, On loan 3 | PASS | Request #18 detail history (record on the deployed service). No screenshot kept | None |
| UAT3-10 | Methipat Mansap | 8 Dec 2026, 16:37 to 16:39 | `v1.0.0-rc1`, `4006f4e`, `kithub-00015-wwd` (same-image redeploy) | P = 16, U = KH-ESP-0003 (unit 8) | Step 1: Deploy demo run [48031236169](https://github.com/RBKarnz/CPE334_KitHub/actions/runs/48031236169) (`workflow_dispatch`, `image_tag` `4006f4e`, 8 Dec 2026 16:37) deployed revision `kithub-00015-wwd`, newer than `kithub-00014-7sm` of UAT3-01; smoke test passed. Step 3 (`custodian1`, run before step 2): KH-ESP-0003 "Available", one loan, Request #16, checked out and returned 4 Dec 2026, 15:13, due 7 Dec 2026, 17:00, Condition Good, and its four history entries, as in UAT3-01; Overdue still lists #4 ("24 Nov 2026, 01:42", "14 days overdue"). Step 2 (`borrower1`): "My history" still lists the six entries of #16 from UAT3-01 step 8, unchanged | PASS | Deploy demo run 48031236169; unit 8 history and `borrower1` history (records on the deployed service). No screenshot kept | None. Steps 2 and 3 ran in the opposite order (the session was already `custodian1`); the result does not depend on the order |
| UAT-06 (re-test) | Methipat Mansap | 5 Dec 2026, about 12:58 to 13:05 | `v1.0.0-rc1`, `4006f4e`, `kithub-00014-7sm` | none | Step 1 (`borrower1`, `wrong-pass-123`): "Username or password is incorrect.", username kept, password empty, still on `/login`. Step 2 (`nobody99`): the same message, nothing says the user does not exist. Step 3: Catalog, bar "Borrower One" and "Borrower". Step 4: Sign out, then `/catalog` opens the sign-in page, no catalog | PASS | No screenshot kept | None |
| UAT-01 (re-test) | Methipat Mansap | 5 Dec 2026, 13:02 to 13:32 | `v1.0.0-rc1`, `4006f4e`, `kithub-00014-7sm` | `borrower1` (section 5: `borrower2` is blocked); N = 3, R = 19, U = KH-ESP-0002 | Step 3: request form, quantity 1, 14 days: "Request #19 submitted.". Step 4: #19 at the top of My requests, Pending, "ESP32 DevKitC × 1", 5 Dec 2026, 13:02. Step 6: approved from the detail page, "Pick up by 9 Dec 2026, 00:00" (approved on Saturday); ESP32 DevKitC 2 available at approval. Steps 7 to 9: dialog "Borrower One (borrower1)", "ESP32 DevKitC — choose 1 of 3 available", only KH-ESP units; button "Check out 1 unit for Request #19"; "Request #19 checked out: KH-ESP-0002, due 21 Dec 2026, 17:00" (= the dialog's preview). Step 10: 2 available. Step 11 (`borrower1`): Checked out, KH-ESP-0002, "Checked out 5 Dec 2026, 13:26", "Due 21 Dec 2026, 17:00" | PASS | Request #19 detail history. No screenshot kept | None. Not listed in section 5 but set by F-07 (Sprint 2): the dialog shows the Borrower and "<item type> — choose n of m available" on separate lines, and the button reads "Check out 1 unit for Request #R" |
| UAT-02 (re-test) | Methipat Mansap | 5 Dec 2026, 13:03 | `v1.0.0-rc1`, `4006f4e`, `kithub-00014-7sm` | `borrower1`; S = 20 with DHT22 temperature and humidity sensor instead of HC-SR04, because `borrower1` holds the open HC-SR04 Request #18 for UAT3-03 | Step 1: Oscilloscope "None available", its Request button disabled. Step 2: "Request #20 submitted.". Step 3: alert "You already have an open request for DHT22 temperature and humidity sensor (Request #20).". Step 4: only #20 is an open DHT22 request | PASS | Request list of `borrower1` (one open DHT22 request). No screenshot kept | None |
| UAT-03 (re-test) | Methipat Mansap | 5 Dec 2026, 13:05 to 13:31 | `v1.0.0-rc1`, `4006f4e`, `kithub-00014-7sm` | R = 19, S = 20 of `borrower1` (section 5); the other Borrower is `borrower2` | Step 1 (signed out): `/api/requests` 401 `UNAUTHENTICATED`. Steps 2 to 7 as `borrower2`: `/pending` Forbidden "You do not have permission to do this."; `/requests/19` "Request not found."; `/api/requests/19` and `/api/requests/999999` 404 `NOT_FOUND`, "Request 19 does not exist." and "Request 999999 does not exist."; My requests #2 to #6 only; POST `/api/requests/20/checkout` 403 `FORBIDDEN`. Steps 8 to 10 as `custodian1`: Catalog has counts and no Request button; POST `/api/requests` 403 `FORBIDDEN`, 21 requests before and after; #19 and #20 unchanged | PASS | Request counts before and after; #19 and #20 details. No screenshot kept | None. Steps 8 to 10 ran after UAT-04, so S was already Checked out (not Pending) at step 10 |
| UAT-04 (re-test) | Methipat Mansap | 5 Dec 2026, 13:25 to 13:32 | `v1.0.0-rc1`, `4006f4e`, `kithub-00014-7sm` | S = 20 (DHT22), M = 5 after approval, V = KH-DHT-0001 | S approved first (section 5). Step 1: two tabs, both list only KH-DHT units. Step 2 (tab A): "Request #20 checked out: KH-DHT-0001, due 21 Dec 2026, 17:00". Step 3 (tab B, KH-DHT-0002): dialog stays open with "Request #20 cannot be checked out because it is CHECKED_OUT, not APPROVED."; the list behind shows #18 and #21 only. Step 4: DHT22 5 available. Step 5: #20 Checked out with KH-DHT-0001 only. Step 6: Sign out, Back, reload: sign-in page, `/api/auth/me` 401. Step 7 (first session, after sign-out and a new session as `borrower1`): #19 and #20 Checked out with U and V, due 21 Dec 2026, 17:00, on `kithub-00014-7sm` | PASS | Request #20 detail history. No screenshot kept | None. Both tabs were `custodian1` in one browser (the in-app browser shares one session), not `custodian2` in a private window. Persistence across a redeploy is UAT3-10 |
| UAT-05 (re-test) | Methipat Mansap | 5 Dec 2026, 13:03 to 13:27 | `v1.0.0-rc1`, `4006f4e`, `kithub-00014-7sm` | `borrower1`; T = 21 | Form: 14 days shows "At most 3 days" and Submit is disabled; 3 days: "Request #21 submitted.". Checkout dialog "Due if checked out now: Thu 10 Dec 2026, 17:00"; "Request #21 checked out: KH-DMM-0002, due 10 Dec 2026, 17:00"; detail "Due 10 Dec 2026, 17:00" | PASS | Request #21 detail. No screenshot kept | None |

For a rejected operation (UAT3-02 step 4, UAT3-06 steps 1 and 2, UAT3-09), keep two pieces of evidence: the rejection, and the protected record afterwards showing that it did not change.

Evidence IDs UAT3-E01 to UAT3-E31 are the numbered screenshots of Teerakarn Noiruksa's run (`01-UAT3-05-s1-overdue-page.jpg` is UAT3-E01), kept in the team's evidence folder.
