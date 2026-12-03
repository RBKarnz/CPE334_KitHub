# NFR-11 measurement: release-image-rc1

- Base URL: http://localhost:3200
- Started: 2026-12-03T15:56:20.576Z; finished: 2026-12-03T15:56:25.504Z; Node v24.14.0
- Commit: 4006f4eacd4288cd2201af35e352883109e9230f; image: local build of 4006f4e server/ (image id sha256:819abe021cb0a240127b3564ef79eb59a0a92b730383f263794a78ecc37f6899); deployed digest sha256:64d79e7a9fdeac4b569c1be22f36feb62f3a151a6b53b97f81e7c1dae48591f8; revision: -
- Method: 5 warm-up and 30 timed GET calls per endpoint, one after another; p95 = nearest rank (29th of 30); target ≤ 2000 ms
- Result: **PASS**

| Endpoint | Role | Status | Bytes | Min ms | Median ms | p95 ms | Max ms | Pass |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `GET /api/categories` | borrower | 200 | 19399 | 11.9 | 15.1 | 19.6 | 20.6 | yes |
| `GET /api/item-types?search=Sensor&available=true` | borrower | 200 | 2464 | 10.4 | 11.5 | 15.2 | 15.8 | yes |
| `GET /api/loans` | custodian | 200 | 21025 | 12.1 | 12.7 | 15.3 | 15.9 | yes |
| `GET /api/loans` | borrower | 200 | 509 | 8.1 | 8.6 | 9.4 | 9.6 | yes |
| `GET /api/requests` | custodian | 200 | 197875 | 38.8 | 40.6 | 48.3 | 70.5 | yes |
| `GET /api/requests?overdue=true` | custodian | 200 | 7564 | 14.2 | 15.3 | 16.9 | 18.1 | yes |
| `GET /api/reports/inventory` | custodian | 200 | 23580 | 16.9 | 17.8 | 18.5 | 18.9 | yes |
| `GET /api/history?borrowerId=3` | custodian | 200 | 11808 | 13.9 | 14.4 | 17.6 | 18.1 | yes |
