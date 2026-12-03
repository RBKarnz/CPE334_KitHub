-- TEST-165 (contract SR-03 8.2, AC-165): the counts taken just before and just after perf-measure
-- runs against the deployed service. Read-only: the session refuses any write.
--
--   psql "<connection typed in your own shell>" -v since_id=0 -f scripts/perf-counts.sql
--
-- First run (before): since_id=0; note "max history id" from the output.
-- Second run (after): since_id=<that max history id>, so the last query lists only the requests
-- moved APPROVED -> EXPIRED during the measurement, with their one System entry each (D-23).
SET default_transaction_read_only = on;
BEGIN;

SELECT now() AS taken_at;

SELECT 'requests ' || status::text AS what, count(*)::int AS n FROM borrow_requests GROUP BY status
UNION ALL SELECT 'loans ' || status::text, count(*)::int FROM loans GROUP BY status
UNION ALL SELECT 'units ' || status::text, count(*)::int FROM units GROUP BY status
UNION ALL SELECT 'history entries', count(*)::int FROM history_entries
UNION ALL SELECT 'max history id', coalesce(max(id), 0)::int FROM history_entries
ORDER BY 1;

-- System expiry entries written after history id :since_id (one per expired request).
SELECT h.id AS history_id, h."requestId" AS request_id, h."fromStatus" AS from_status, h."toStatus" AS to_status,
       h."occurredAt" AS occurred_at, r.status::text AS request_status_now
FROM history_entries h
JOIN borrow_requests r ON r.id = h."requestId"
WHERE h.id > :since_id AND h."actorType" = 'SYSTEM' AND h."entityType" = 'REQUEST' AND h."toStatus" = 'EXPIRED'
ORDER BY h.id;

ROLLBACK;
