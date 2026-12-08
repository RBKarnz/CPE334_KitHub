# NFR-11 measurement: deployed-rc1

- Base URL: https://kithub-itgltxbgxa-as.a.run.app
- Started: 2026-12-03T16:07:46.935Z; finished: 2026-12-03T16:07:57.608Z; Node v26.13.0
- Commit: 4006f4eacd4288cd2201af35e352883109e9230f; image: sha256:64d79e7a9fdeac4b569c1be22f36feb62f3a151a6b53b97f81e7c1dae48591f8; revision: kithub-00014-7sm
- Method: 5 warm-up and 30 timed GET calls per endpoint, one after another; p95 = nearest rank (29th of 30); target ≤ 2000 ms
- Result: **PASS**

| Endpoint | Role | Status | Bytes | Min ms | Median ms | p95 ms | Max ms | Pass |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `GET /api/categories` | borrower | 200 | 2280 | 31.4 | 34.3 | 39.6 | 44.6 | yes |
| `GET /api/item-types?search=Sensor&available=true` | borrower | 200 | 484 | 32.4 | 35.8 | 40 | 41.9 | yes |
| `GET /api/loans` | custodian | 200 | 1749 | 28.8 | 31.3 | 36.2 | 37.6 | yes |
| `GET /api/loans` | borrower | 200 | 12 | 18.9 | 20.4 | 22.5 | 24.2 | yes |
| `GET /api/requests` | custodian | 200 | 9025 | 45.2 | 48.2 | 57.7 | 60.2 | yes |
| `GET /api/requests?overdue=true` | custodian | 200 | 666 | 36.6 | 39.5 | 47.5 | 62.7 | yes |
| `GET /api/reports/inventory` | custodian | 200 | 2013 | 36 | 39.4 | 43.4 | 43.9 | yes |
| `GET /api/history?borrowerId=3` | custodian | 200 | 12044 | 41.5 | 45.2 | 64.9 | 68.4 | yes |
