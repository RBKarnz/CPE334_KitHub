// Expiry of approved requests (D-23) and the available count with reservations (BR-01), contract
// F-10 3.1, 3.5, 3.6, 3.8. Both run inside the caller's transaction.
import { ActorType, HistoryEntity, Prisma, RequestStatus } from "@prisma/client";
import { isPickupWindowEnded, pickupWindowEnd } from "../../domain/due-date.js";
import { availableAfterReservations } from "../../domain/request-rules.js";

/**
 * Moves every APPROVED request whose pickup window has ended to EXPIRED, with one System history
 * entry each (contract F-10 3.5). Reads every APPROVED request (F10-D9), locks the ended ones in
 * ascending ID, then runs one conditional update; only the IDs it returns get an entry, so two
 * calls that find the same request write one entry (AC-129). Returns the expired IDs.
 */
export async function expireEndedRequests(tx: Prisma.TransactionClient, now: Date): Promise<number[]> {
  const approved = await tx.borrowRequest.findMany({
    where: { status: RequestStatus.APPROVED, decidedAt: { not: null } },
    select: { id: true, decidedAt: true },
  });
  const ended = approved.filter((r) => isPickupWindowEnded(r.decidedAt!, now));
  if (ended.length === 0) return [];
  const ids = ended.map((r) => r.id);

  // Lock in ID order first: an UPDATE alone locks in plan order, which is not ID order (3.5, 3.8).
  await tx.$queryRaw`
    SELECT id FROM borrow_requests WHERE id = ANY(${ids}::int[]) AND status = 'APPROVED' ORDER BY id FOR UPDATE`;
  // Raw SQL does not fill Prisma's @updatedAt, so the statement sets it.
  const moved = await tx.$queryRaw<{ id: number }[]>`
    UPDATE borrow_requests SET status = 'EXPIRED', "updatedAt" = ${now}
    WHERE id = ANY(${ids}::int[]) AND status = 'APPROVED'
    RETURNING id`;
  if (moved.length === 0) return [];

  const endById = new Map(ended.map((r) => [r.id, pickupWindowEnd(r.decidedAt!)]));
  await tx.historyEntry.createMany({
    data: moved.map(({ id }) => ({
      // The window end, not the time of the check, so a later expiry writes the same entry (F10-D7).
      occurredAt: endById.get(id)!,
      actorType: ActorType.SYSTEM,
      actorUserId: null,
      entityType: HistoryEntity.REQUEST,
      requestId: id,
      action: "STATUS_CHANGED",
      fromStatus: RequestStatus.APPROVED,
      toStatus: RequestStatus.EXPIRED,
    })),
  });
  return moved.map(({ id }) => id);
}

/**
 * The available count per item type: AVAILABLE units minus the quantities on lines of APPROVED
 * requests, never below 0 (F10-D2). Keep this ONE statement (F10-D10): it reads one snapshot. As
 * two queries, a checkout committing between them (APPROVED lines become ON_LOAN units) is missed
 * by both, and its units look free. `itemTypeIds` limits the result; without it, every item type.
 */
export async function availableCounts(tx: Prisma.TransactionClient, itemTypeIds?: number[]): Promise<Map<number, number>> {
  const filter = itemTypeIds ? Prisma.sql`WHERE it.id = ANY(${itemTypeIds}::int[])` : Prisma.empty;
  const rows = await tx.$queryRaw<{ itemTypeId: number; available: number; reserved: number }[]>`
    SELECT it.id AS "itemTypeId",
      (SELECT count(*) FROM units u WHERE u."itemTypeId" = it.id AND u.status = 'AVAILABLE')::int AS available,
      (SELECT coalesce(sum(rl.quantity), 0) FROM request_lines rl
         JOIN borrow_requests r ON r.id = rl."requestId"
       WHERE rl."itemTypeId" = it.id AND r.status = 'APPROVED')::int AS reserved
    FROM item_types it ${filter}`;
  return new Map(rows.map((r) => [r.itemTypeId, availableAfterReservations(r.available, r.reserved)]));
}
