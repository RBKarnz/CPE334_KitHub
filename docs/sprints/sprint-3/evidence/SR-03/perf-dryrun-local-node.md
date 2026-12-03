# NFR-11 measurement: dryrun-local-node

- Base URL: http://localhost:3200
- Started: 2026-12-02T13:45:38.436Z; finished: 2026-12-02T13:45:43.007Z; Node v24.14.0
- Commit: 6dd387a-wip; image: -; revision: -
- Method: 5 warm-up and 30 timed GET calls per endpoint, one after another; p95 = nearest rank (29th of 30); target ≤ 2000 ms
- Result: **PASS** (dry run: some rows skipped)

| Endpoint | Role | Status | Bytes | Min ms | Median ms | p95 ms | Max ms | Pass |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `GET /api/categories` | borrower | 200 | 19399 | 7.9 | 12.3 | 15 | 27.8 | yes |
| `GET /api/item-types?search=Sensor&available=true` | borrower | 200 | 2464 | 9 | 11.1 | 14.5 | 15.6 | yes |
| `GET /api/loans` | custodian | 200 | 21025 | 10.7 | 11.7 | 13.2 | 14.4 | yes |
| `GET /api/loans` | borrower | 200 | 509 | 6.1 | 7.1 | 10 | 10.1 | yes |
| `GET /api/requests` | custodian | 200 | 197875 | 35.1 | 46 | 94.1 | 101.5 | yes |
| `GET /api/requests?overdue=true` | custodian | 200 | 7564 | 6.7 | 8.7 | 19.4 | 19.8 | yes |
| `GET /api/reports/inventory` | custodian | 200 | 23580 | 8.3 | 18.1 | 33.5 | 34.4 | yes |
| `GET /api/history?borrowerId=3` | custodian | skipped | - | - | - | - | - | - |
