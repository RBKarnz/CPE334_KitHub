// History per unit and per Borrower (contract F-13 3.3, 3.4, 5.1, 5.2). Read only: no call writes
// a history entry or changes a record (BR-16). Both views list newest first (F13-D1).
import { HistoryEntity, Prisma, Role, type PrismaClient } from "@prisma/client";
import { NotFoundError } from "../../core/errors.js";
import { expireEndedRequests } from "../requests/expiry.js";

const userSummary = { select: { id: true, username: true, displayName: true } } as const;

/** A history item of contract 3.4: historySelect (F06-D5) with the actor's role, request and loan. */
const itemSelect = {
  id: true,
  occurredAt: true,
  actorType: true,
  actorUser: { select: { id: true, username: true, displayName: true, role: true } },
  entityType: true,
  action: true,
  fromStatus: true,
  toStatus: true,
  details: true,
  requestId: true,
  loan: {
    select: {
      id: true,
      returnCondition: true,
      unit: { select: { id: true, assetTag: true } },
      requestLine: { select: { itemType: { select: { id: true, name: true } } } },
    },
  },
} satisfies Prisma.HistoryEntrySelect;

type ItemRow = Prisma.HistoryEntryGetPayload<{ select: typeof itemSelect }>;

/** Newest first; entries of one transaction share occurredAt and keep their written order, reversed. */
const NEWEST_FIRST: Prisma.HistoryEntryOrderByWithRelationInput[] = [{ occurredAt: "desc" }, { id: "desc" }];

/**
 * `hideCustodians` is the Borrower's own view: a Custodian actor is `null` with its role kept, so
 * the Borrower sees "A Custodian" and never which one (F13-D2, F03-D7, F06-D4).
 */
function toItem(row: ItemRow, hideCustodians: boolean) {
  const u = row.actorUser;
  const hidden = hideCustodians && u?.role === Role.CUSTODIAN;
  return {
    id: row.id,
    occurredAt: row.occurredAt,
    actorType: row.actorType,
    actorRole: u?.role ?? null,
    actor: u && !hidden ? { id: u.id, username: u.username, displayName: u.displayName } : null,
    entityType: row.entityType,
    action: row.action,
    fromStatus: row.fromStatus,
    toStatus: row.toStatus,
    details: row.details,
    request: row.requestId === null ? null : { id: row.requestId },
    loan:
      row.entityType === HistoryEntity.LOAN && row.loan
        ? {
            id: row.loan.id,
            unit: row.loan.unit,
            itemType: row.loan.requestLine.itemType,
            returnCondition: row.loan.returnCondition,
          }
        : null,
  };
}

/** The unit history reads in one snapshot, so the header, loans and entries agree (F13-D8). */
const SNAPSHOT = { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead };

export function historyService(prisma: PrismaClient) {
  return {
    /** GET /units/:id/history (5.1, F13-D8): the unit, its loans and its entries in one read. */
    async unitHistory(unitId: number) {
      const [unit, loans, entries] = await prisma.$transaction(
        [
          prisma.unit.findUnique({
            where: { id: unitId },
            select: { id: true, assetTag: true, status: true, itemType: { select: { id: true, name: true } } },
          }),
          prisma.loan.findMany({
            where: { unitId },
            orderBy: [{ checkedOutAt: "desc" }, { id: "desc" }],
            select: {
              id: true,
              status: true,
              checkedOutAt: true,
              checkedOutBy: userSummary,
              dueAt: true,
              returnedAt: true,
              returnedBy: userSummary,
              returnCondition: true,
              requestLine: { select: { request: { select: { id: true, borrower: userSummary } } } },
            },
          }),
          // UNIT entries and the LOAN entries of its loans both carry unitId (F-07 3.6, F-08).
          prisma.historyEntry.findMany({ where: { unitId }, orderBy: NEWEST_FIRST, select: itemSelect }),
        ],
        SNAPSHOT,
      );
      if (!unit) throw new NotFoundError(`Unit ${unitId} does not exist.`);
      return {
        unit,
        loans: loans.map(({ requestLine, ...loan }) => ({
          id: loan.id,
          status: loan.status,
          request: { id: requestLine.request.id },
          borrower: requestLine.request.borrower,
          checkedOutAt: loan.checkedOutAt,
          checkedOutBy: loan.checkedOutBy,
          dueAt: loan.dueAt,
          returnedAt: loan.returnedAt,
          returnedBy: loan.returnedBy,
          returnCondition: loan.returnCondition,
        })),
        entries: entries.map((row) => toItem(row, false)),
      };
    },

    /**
     * GET /history (5.2): the REQUEST and LOAN entries of the Borrower's requests (3.3). UNIT
     * entries are left out, also those that carry a requestId (checkout and return).
     * `asBorrower` is the Borrower's own view, which hides the Custodians (F13-D2).
     */
    async borrowerHistory(borrowerId: number, asBorrower: boolean) {
      // F13-D5 (D-23): expiry first, in one transaction with the read, so an ended pickup window
      // shows its System entry, as on My requests (F-10 3.3).
      const [borrower, entries] = await prisma.$transaction(async (tx) => {
        await expireEndedRequests(tx, new Date());
        return Promise.all([
          tx.user.findUnique({ where: { id: borrowerId }, select: { id: true, username: true, displayName: true, role: true } }),
          tx.historyEntry.findMany({
            where: { entityType: { in: [HistoryEntity.REQUEST, HistoryEntity.LOAN] }, request: { borrowerId } },
            orderBy: NEWEST_FIRST,
            select: itemSelect,
          }),
        ]);
      });
      // A Custodian's own id is not a Borrower (F13-D3).
      if (!borrower || borrower.role !== Role.BORROWER) throw new NotFoundError(`Borrower ${borrowerId} does not exist.`);
      return {
        borrower: { id: borrower.id, username: borrower.username, displayName: borrower.displayName },
        entries: entries.map((row) => toItem(row, asBorrower)),
      };
    },
  };
}
