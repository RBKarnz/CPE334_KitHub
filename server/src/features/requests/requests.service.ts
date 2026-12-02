// Borrow requests: create, list and detail (contract F-02 3 and 4; multi-line create, contract F-04 3;
// edit and cancel, contract F-05 3); approve and reject, and the
// Custodian detail with history (contract F-06 3 and 5). F-10: every call of contract F-10 3.3
// first expires the ended APPROVED requests in its transaction, and approval counts reservations.
import {
  ActorType,
  HistoryEntity,
  LoanStatus,
  RequestStatus,
  Role,
  type Prisma,
  type PrismaClient,
} from "@prisma/client";
import type { AuthUser } from "../../core/middleware/authenticate.js";
import { ConflictError, NotFoundError } from "../../core/errors.js";
import { BORROW_LIMIT_UNITS, earliestActiveDue, requestRuleViolation, shortLines } from "../../domain/request-rules.js";
import { assertTransition } from "../../domain/transitions.js";
import { availableCounts, expireEndedRequests } from "./expiry.js";
import type { CreateRequestBody, ListRequestsQuery } from "./requests.schemas.js";
import { historySelect, requestSelect, toHistoryView, toRequestView, type RequestRow } from "./requests.view.js";

/** Open requests block a second request for the same item type (BR-04, SRS glossary). */
const OPEN_STATUSES = [RequestStatus.PENDING, RequestStatus.APPROVED];

/** A Borrower may cancel a PENDING or APPROVED request (FR-12, BR-10). */
const CANCELLABLE: RequestStatus[] = [RequestStatus.PENDING, RequestStatus.APPROVED];

const lineField = (i: number, field: "itemTypeId" | "quantity") => `lines[${i}].${field}`;
const days = (n: number) => `${n} day${n === 1 ? "" : "s"}`;
const units = (n: number) => `${n} available unit${n === 1 ? "" : "s"}`;

/**
 * Reads the facts for every line inside the caller's transaction and throws the first broken rule
 * (contract F-04 3.5): 404 for the first item type that does not exist, in body order, then the
 * rules in the order of requestRuleViolation. Each 409 names the first failing line in its message
 * and lists every failing line in `details`. `exceptRequestId` leaves out the request being edited
 * from BR-04 (F-05).
 */
export async function assertRequestRules(
  tx: Prisma.TransactionClient,
  borrowerId: number,
  body: CreateRequestBody,
  exceptRequestId?: number,
) {
  const ids = body.lines.map((l) => l.itemTypeId);
  const itemTypes = await tx.itemType.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true, maxLoanDays: true, maxQuantityPerRequest: true },
  });
  const byId = new Map(itemTypes.map((t) => [t.id, t]));
  const missing = body.lines.findIndex((l) => !byId.has(l.itemTypeId));
  if (missing >= 0) {
    const itemTypeId = body.lines[missing].itemTypeId;
    throw new NotFoundError(`Item type ${itemTypeId} does not exist.`, [
      { field: lineField(missing, "itemTypeId"), issue: "Item type does not exist" },
    ]);
  }

  // F-11: one application clock per call (F11-D1), so tests can fix it.
  const now = new Date();
  const [openLines, availableById, overdue, held] = await Promise.all([
    tx.requestLine.findMany({
      where: {
        itemTypeId: { in: ids },
        request: {
          borrowerId,
          status: { in: OPEN_STATUSES },
          ...(exceptRequestId !== undefined ? { id: { not: exceptRequestId } } : {}),
        },
      },
      orderBy: { requestId: "asc" },
      select: { itemTypeId: true, requestId: true },
    }),
    // BR-01 with reservations, one statement (F-10 F10-D10), never stored (DD-08).
    availableCounts(tx, ids),
    // BR-15: the Borrower's overdue requests (F11-D1).
    tx.borrowRequest.findMany({
      where: { borrowerId, status: RequestStatus.CHECKED_OUT, lines: { some: { loans: { some: { status: LoanStatus.ACTIVE, dueAt: { lt: now } } } } } },
      select: { id: true, lines: { select: { loans: { where: { status: LoanStatus.ACTIVE }, select: { status: true, dueAt: true } } } } },
    }),
    // BR-14 (D-20): ACTIVE loans plus the lines of open requests, the edited request left out.
    // Keep this ONE statement: it reads one snapshot. As two queries, a checkout committing
    // between them (APPROVED lines become ACTIVE loans) is missed by both, and held is undercounted.
    tx.$queryRaw<{ held: number }[]>`
      SELECT (
        (SELECT count(*) FROM loans l
           JOIN request_lines rl ON rl.id = l."requestLineId"
           JOIN borrow_requests r ON r.id = rl."requestId"
         WHERE l.status = 'ACTIVE' AND r."borrowerId" = ${borrowerId})
        +
        (SELECT coalesce(sum(rl.quantity), 0) FROM request_lines rl
           JOIN borrow_requests r ON r.id = rl."requestId"
         WHERE r."borrowerId" = ${borrowerId} AND r.status IN ('PENDING', 'APPROVED')
           AND r.id <> ${exceptRequestId ?? 0})
      )::int AS held`,
  ]);
  const overdueIds = overdue
    .sort((a, b) => earliestActiveDue(a) - earliestActiveDue(b) || a.id - b.id)
    .map((r) => r.id);
  const heldUnits = held[0].held;
  const openById = new Map<number, number>();
  for (const l of openLines) if (!openById.has(l.itemTypeId)) openById.set(l.itemTypeId, l.requestId);

  const facts = body.lines.map((l) => {
    const t = byId.get(l.itemTypeId)!;
    return {
      name: t.name,
      quantity: l.quantity,
      maxQuantityPerRequest: t.maxQuantityPerRequest,
      maxLoanDays: t.maxLoanDays,
      availableCount: availableById.get(l.itemTypeId) ?? 0,
      openRequestId: openById.get(l.itemTypeId) ?? null,
    };
  });
  const violation = requestRuleViolation({ lines: facts, loanDays: body.loanDays, overdueRequestIds: overdueIds, heldUnits });
  if (!violation) return;

  if (violation.rule === "OVERDUE_BLOCK")
    throw new ConflictError(
      violation.rule,
      `You cannot make a new request while Request #${overdueIds[0]} is overdue. Return every unit of it first.`,
      overdueIds.map((id) => ({ field: "body", issue: `Request #${id} is overdue` })),
    );
  if (violation.rule === "BORROW_LIMIT") {
    const asked = body.lines.reduce((sum, l) => sum + l.quantity, 0);
    throw new ConflictError(
      violation.rule,
      `You can hold at most ${BORROW_LIMIT_UNITS} units. You hold ${heldUnits} and asked for ${asked}.`,
      [{ field: "lines", issue: `${heldUnits} held + ${asked} asked > ${BORROW_LIMIT_UNITS}` }],
    );
  }

  const first = facts[violation.lines[0]];
  switch (violation.rule) {
    case "DUPLICATE_OPEN_REQUEST":
      throw new ConflictError(
        violation.rule,
        `You already have an open request for ${first.name} (Request #${first.openRequestId}).`,
        violation.lines.map((i) => ({
          field: lineField(i, "itemTypeId"),
          issue: `Open request #${facts[i].openRequestId} has this item type`,
        })),
      );
    case "QUANTITY_LIMIT":
      throw new ConflictError(
        violation.rule,
        `You can request at most ${first.maxQuantityPerRequest} ${first.name} at a time.`,
        violation.lines.map((i) => ({ field: lineField(i, "quantity"), issue: `Maximum ${facts[i].maxQuantityPerRequest}` })),
      );
    case "LOAN_LENGTH_LIMIT":
      throw new ConflictError(
        violation.rule,
        `The loan length can be at most ${days(first.maxLoanDays)} because of ${first.name}.`,
        [{ field: "loanDays", issue: `Maximum ${first.maxLoanDays} (${first.name})` }],
      );
    case "ITEM_TYPE_UNAVAILABLE":
      throw unavailable(facts, violation.lines);
  }
}

/** 409 ITEM_TYPE_UNAVAILABLE naming the first short line, one detail per short line (F-04 3.5; approval, F10-D5). */
function unavailable(facts: { name: string; quantity: number; availableCount: number }[], short: number[]) {
  const first = facts[short[0]];
  return new ConflictError(
    "ITEM_TYPE_UNAVAILABLE",
    first.availableCount === 0
      ? `${first.name} has no available units.`
      : `${first.name} has only ${units(first.availableCount)}; you asked for ${first.quantity}.`,
    short.map((i) => ({ field: lineField(i, "itemTypeId"), issue: `${facts[i].availableCount} available` })),
  );
}


/**
 * Approval check of contract F-10 3.7 (after expiry): the request row (404, 409 INVALID_STATE when
 * not PENDING), then its item types locked in ascending ID (F10-D6, 3.8), then each line against the
 * available count with the other APPROVED requests' reservations (409 ITEM_TYPE_UNAVAILABLE, F10-D5).
 * Two approvals of the same item type wait for each other's lock, so neither over-reserves (AC-130).
 */
async function assertReservable(tx: Prisma.TransactionClient, id: number, verb: string) {
  const [row] = await tx.$queryRaw<{ status: string }[]>`
    SELECT status::text AS status FROM borrow_requests WHERE id = ${id} FOR UPDATE`;
  if (!row) throw new NotFoundError(`Request ${id} does not exist.`);
  if (row.status !== RequestStatus.PENDING)
    throw new ConflictError("INVALID_STATE", `Request #${id} cannot be ${verb} because it is ${row.status}, not PENDING.`);

  const lines = await tx.requestLine.findMany({
    where: { requestId: id },
    orderBy: { id: "asc" },
    select: { itemTypeId: true, quantity: true, itemType: { select: { name: true } } },
  });
  const ids = [...new Set(lines.map((l) => l.itemTypeId))];
  await tx.$queryRaw`SELECT id FROM item_types WHERE id = ANY(${ids}::int[]) ORDER BY id FOR UPDATE`;
  const available = await availableCounts(tx, ids);
  const facts = lines.map((l) => ({ name: l.itemType.name, quantity: l.quantity, availableCount: available.get(l.itemTypeId) ?? 0 }));
  const short = shortLines(facts);
  if (short.length > 0) throw unavailable(facts, short);
}

/** A Borrower sees only their own requests; a Custodian sees all (BR-05, DD-06). */
const scopeFor = (user: AuthUser): Prisma.BorrowRequestWhereInput =>
  user.role === Role.BORROWER ? { borrowerId: user.id } : {};

/** A decision and the words of its messages (contract F-06 F06-D6). */
const DECISIONS = {
  approve: { to: RequestStatus.APPROVED, verb: "approved" },
  reject: { to: RequestStatus.REJECTED, verb: "rejected" },
} as const;

export type Decision = keyof typeof DECISIONS;

export function requestsService(prisma: PrismaClient) {
  return {
    /**
     * Creates a PENDING request owned by the signed-in Borrower with every line and one loan length
     * (contract F-04 3.1). Check order after the schema (3.5): lock the Borrower row, item types
     * exist in body order (404), then the rules BR-04 → BR-07 → BR-08 → BR-01 (409).
     */
    async create(user: AuthUser, body: CreateRequestBody) {
      const id = await prisma.$transaction(async (tx) => {
        // One timestamp for createdAt and the history entry (F02-D5).
        const now = new Date();
        // Lock the Borrower's row, so one Borrower's creates run one after another and the
        // second one sees the first request (BR-04 under concurrency, DD-05, SDS 4.7).
        await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.id} FOR UPDATE`;
        // F-10 3.7: expiry after the Borrower lock, so an ended request no longer counts (BR-01, BR-04, BR-14).
        await expireEndedRequests(tx, now);
        await assertRequestRules(tx, user.id, body);

        // The owner is always the session user (BR-05). Lines in body order (F04-D7).
        const created = await tx.borrowRequest.create({
          data: {
            borrowerId: user.id,
            status: RequestStatus.PENDING,
            createdAt: now,
            loanDays: body.loanDays,
            lines: { create: body.lines.map(({ itemTypeId, quantity }) => ({ itemTypeId, quantity })) },
          },
          select: { id: true },
        });
        // History in the same transaction (BR-16, contract F-02 3.4, F-04 3.6).
        await tx.historyEntry.create({
          data: {
            occurredAt: now,
            actorType: ActorType.USER,
            actorUserId: user.id,
            entityType: HistoryEntity.REQUEST,
            requestId: created.id,
            action: "CREATED",
            fromStatus: null,
            toStatus: RequestStatus.PENDING,
          },
        });
        return created.id;
      });

      const row = await prisma.borrowRequest.findUniqueOrThrow({ where: { id }, select: requestSelect });
      return toRequestView(row, user.role);
    },

    /**
     * PATCH /requests/:id (contract F-05 3.1, 5.1): the Borrower's own PENDING request gets the whole
     * new content, checked as a new request (BR-10). Check order (3.5): lock the Borrower row, then
     * the request row within the Borrower's scope (404), PENDING (409 INVALID_STATE), then the F-04
     * checks where BR-04 ignores this request (F05-D3). A kept item type keeps its line (F05-D4); a
     * no-change edit writes nothing (F05-D5).
     */
    async edit(user: AuthUser, id: number, body: CreateRequestBody) {
      await prisma.$transaction(async (tx) => {
        const now = new Date();
        await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.id} FOR UPDATE`;
        await expireEndedRequests(tx, now);
        const [row] = await tx.$queryRaw<{ status: string; loanDays: number | null }[]>`
          SELECT status::text AS status, "loanDays" FROM borrow_requests
          WHERE id = ${id} AND "borrowerId" = ${user.id} FOR UPDATE`;
        if (!row) throw new NotFoundError(`Request ${id} does not exist.`);
        if (row.status !== RequestStatus.PENDING)
          throw new ConflictError("INVALID_STATE", `Request #${id} cannot be edited because it is ${row.status}, not PENDING.`);

        await assertRequestRules(tx, user.id, body, id);

        const stored = await tx.requestLine.findMany({
          where: { requestId: id },
          orderBy: { id: "asc" },
          select: { id: true, itemTypeId: true, quantity: true },
        });
        // SDS 4.6: the entry keeps the lines ordered by itemTypeId.
        const content = (loanDays: number | null, lines: { itemTypeId: number; quantity: number }[]) => ({
          loanDays,
          lines: [...lines].sort((a, b) => a.itemTypeId - b.itemTypeId).map(({ itemTypeId, quantity }) => ({ itemTypeId, quantity })),
        });
        const before = content(row.loanDays, stored);
        const after = content(body.loanDays, body.lines);
        if (JSON.stringify(before) === JSON.stringify(after)) return;

        const wanted = new Map(body.lines.map((l) => [l.itemTypeId, l.quantity]));
        const kept = new Set<number>();
        for (const line of stored) {
          const quantity = wanted.get(line.itemTypeId);
          if (quantity === undefined) await tx.requestLine.delete({ where: { id: line.id } });
          else {
            kept.add(line.itemTypeId);
            if (quantity !== line.quantity) await tx.requestLine.update({ where: { id: line.id }, data: { quantity } });
          }
        }
        // New item types get new lines after the kept ones, in body order (F05-D4).
        for (const line of body.lines.filter((l) => !kept.has(l.itemTypeId)))
          await tx.requestLine.create({ data: { requestId: id, itemTypeId: line.itemTypeId, quantity: line.quantity } });

        await tx.borrowRequest.update({ where: { id }, data: { loanDays: body.loanDays } });
        await tx.historyEntry.create({
          data: {
            occurredAt: now,
            actorType: ActorType.USER,
            actorUserId: user.id,
            entityType: HistoryEntity.REQUEST,
            requestId: id,
            action: "EDITED",
            fromStatus: null,
            toStatus: null,
            details: { before, after },
          },
        });
      });
      const row = await prisma.borrowRequest.findUniqueOrThrow({ where: { id }, select: requestSelect });
      return toRequestView(row, user.role);
    },

    /**
     * POST /requests/:id/cancel (contract F-05 3.1, 5.2): the Borrower's own PENDING or APPROVED
     * request becomes CANCELLED with one history entry. The row is locked first, so the state read is
     * the one the conditional update sees (3.7); no unit changes (D-15).
     */
    async cancel(user: AuthUser, id: number) {
      await prisma.$transaction(async (tx) => {
        const now = new Date();
        // The Borrower row first, as create and edit do (SDS 4.7). The history insert below takes a
        // key-share lock on that row (actorUserId); locking the request row first deadlocked with a
        // concurrent edit, which holds the Borrower row and waits for the request row (TEST-78 (b)).
        await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.id} FOR UPDATE`;
        // F-10: an ended APPROVED request is EXPIRED before the state check (409 INVALID_STATE, AC-128).
        await expireEndedRequests(tx, now);
        const [row] = await tx.$queryRaw<{ status: RequestStatus }[]>`
          SELECT status::text AS status FROM borrow_requests WHERE id = ${id} AND "borrowerId" = ${user.id} FOR UPDATE`;
        if (!row) throw new NotFoundError(`Request ${id} does not exist.`);
        if (!CANCELLABLE.includes(row.status))
          throw new ConflictError("INVALID_STATE", `Request #${id} cannot be cancelled because it is ${row.status}.`);
        assertTransition("REQUEST", row.status, RequestStatus.CANCELLED);

        const moved = await tx.borrowRequest.updateMany({
          where: { id, status: { in: CANCELLABLE } },
          data: { status: RequestStatus.CANCELLED },
        });
        if (moved.count === 0) {
          // Not reached while the row lock is held; kept as the SDS 4.7 guard.
          const current = await tx.borrowRequest.findUniqueOrThrow({ where: { id }, select: { status: true } });
          throw new ConflictError("INVALID_STATE", `Request #${id} cannot be cancelled because it is ${current.status}.`);
        }
        await tx.historyEntry.create({
          data: {
            occurredAt: now,
            actorType: ActorType.USER,
            actorUserId: user.id,
            entityType: HistoryEntity.REQUEST,
            requestId: id,
            action: "STATUS_CHANGED",
            fromStatus: row.status,
            toStatus: RequestStatus.CANCELLED,
          },
        });
      });
      const row = await prisma.borrowRequest.findUniqueOrThrow({ where: { id }, select: requestSelect });
      return toRequestView(row, user.role);
    },

    /** Borrower: own requests, newest first. Custodian: all requests, oldest first (F02-D4). */
    async list(user: AuthUser, query: ListRequestsQuery) {
      const now = new Date();
      // F-10 3.3: expiry and the read in one transaction, so the list shows the states after expiry.
      return prisma.$transaction(async (tx) => {
        await expireEndedRequests(tx, now);
        if (query.overdue) {
          // F-11 5.2: overdue requests in scope, earliest active due date first, then id (F11-D8).
          const rows = await tx.borrowRequest.findMany({
            where: {
              ...scopeFor(user),
              status: RequestStatus.CHECKED_OUT,
              lines: { some: { loans: { some: { status: LoanStatus.ACTIVE, dueAt: { lt: now } } } } },
            },
            select: requestSelect,
          });
          rows.sort((a, b) => earliestActiveDue(a) - earliestActiveDue(b) || a.id - b.id);
          return rows.map((row) => toRequestView(row, user.role, now));
        }
        const direction = user.role === Role.BORROWER ? "desc" : "asc";
        const rows = await tx.borrowRequest.findMany({
          where: { ...scopeFor(user), ...(query.status ? { status: query.status } : {}) },
          orderBy: [{ createdAt: direction }, { id: direction }],
          select: requestSelect,
        });
        return rows.map((row) => toRequestView(row, user.role, now));
      });
    },

    /**
     * Another Borrower's request gets the same 404 as one that does not exist (DD-06). A Custodian
     * also gets the request's history, oldest first (FR-30, F06-D5). F-10: expiry runs first.
     */
    async get(user: AuthUser, id: number) {
      const now = new Date();
      return prisma.$transaction(async (tx) => {
        await expireEndedRequests(tx, now);
        const row = await tx.borrowRequest.findFirst({ where: { id, ...scopeFor(user) }, select: requestSelect });
        if (!row) throw new NotFoundError(`Request ${id} does not exist.`);
        return this.detail(user, row, tx);
      });
    },

    /** The detail shape: the request view, plus `history` for a Custodian (F06-D4, F06-D5). */
    async detail(user: AuthUser, row: RequestRow, client: Prisma.TransactionClient = prisma) {
      const view = toRequestView(row, user.role);
      if (user.role !== Role.CUSTODIAN) return view;
      const history = await client.historyEntry.findMany({
        where: { requestId: row.id },
        orderBy: [{ occurredAt: "asc" }, { id: "asc" }],
        select: historySelect,
      });
      return { ...view, history: history.map(toHistoryView) };
    },

    /**
     * Approves or rejects a PENDING request as a whole (FR-13, FR-14, BR-09). In one transaction:
     * a conditional update WHERE status = 'PENDING', then one history entry with the same time
     * (contract F-06 3.1, 3.6). 0 rows updated → re-read: 404 if missing, else 409 INVALID_STATE
     * with the state another call set (3.5, 3.7).
     */
    async decide(user: AuthUser, id: number, decision: Decision, reason?: string) {
      const { to, verb } = DECISIONS[decision];
      assertTransition("REQUEST", RequestStatus.PENDING, to);
      await prisma.$transaction(async (tx) => {
        // One timestamp for decidedAt and occurredAt (contract F-06 3.6).
        const now = new Date();
        // F-10 3.7: expiry first, so an ended request is EXPIRED (409 INVALID_STATE, AC-128).
        await expireEndedRequests(tx, now);
        if (decision === "approve") await assertReservable(tx, id, verb);
        const moved = await tx.borrowRequest.updateMany({
          where: { id, status: RequestStatus.PENDING },
          data: {
            status: to,
            decidedById: user.id,
            decidedAt: now,
            ...(decision === "reject" ? { rejectionReason: reason } : {}),
          },
        });
        if (moved.count === 0) {
          const current = await tx.borrowRequest.findUnique({ where: { id }, select: { status: true } });
          if (!current) throw new NotFoundError(`Request ${id} does not exist.`);
          throw new ConflictError(
            "INVALID_STATE",
            `Request #${id} cannot be ${verb} because it is ${current.status}, not PENDING.`,
          );
        }
        // History in the same transaction (BR-16, contract F-06 3.6).
        await tx.historyEntry.create({
          data: {
            occurredAt: now,
            actorType: ActorType.USER,
            actorUserId: user.id,
            entityType: HistoryEntity.REQUEST,
            requestId: id,
            action: "STATUS_CHANGED",
            fromStatus: RequestStatus.PENDING,
            toStatus: to,
            ...(decision === "reject" ? { details: { reason: reason! } } : {}),
          },
        });
      });
      const row = await prisma.borrowRequest.findUniqueOrThrow({ where: { id }, select: requestSelect });
      return this.detail(user, row);
    },
  };
}
