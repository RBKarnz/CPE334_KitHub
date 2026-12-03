// Performance data set for NFR-11 (contract SR-03 3.2, D-24, TEST-164): 6 categories, 120 item
// types, 500 units, 42 users, 300 requests over every state and their history, written directly.
// Runs only on a database whose name ends with "_perf" (SR03-D2), and empties it first.
//
//   DATABASE_URL=postgresql://…/kithub_perf  PERF_PASSWORD=<chosen in your shell>  npx tsx scripts/perf-seed.ts
//
// The accounts' password comes from PERF_PASSWORD and is never written to a file or printed.
import {
  ActorType,
  HistoryEntity,
  LoanStatus,
  PrismaClient,
  RequestStatus,
  ReturnCondition,
  Role,
  UnitStatus,
  type Prisma,
} from "@prisma/client";
import { hashPassword } from "../src/features/auth/password.js";
import { assertPerfDatabase } from "./perf-lib.js";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** The demo seed's category names (3.2). */
const CATEGORIES = [
  "Microcontroller boards",
  "Single-board computers",
  "Sensors and modules",
  "Component kits",
  "Cables and accessories",
  "Instruments",
];
/** Item type n is named "<WORD n mod 10> <nnn>", so a search for "Sensor" matches 12 of 120 (3.2). */
const WORDS = ["Sensor", "Board", "Cable", "Meter", "Module", "Probe", "Driver", "Display", "Adapter", "Tool"];

/** 300 requests (3.2). CHECKED_OUT: 20 with 2 units and 20 with 1, so 60 ACTIVE loans; 10 overdue. */
const REQUESTS: [RequestStatus, number][] = [
  [RequestStatus.PENDING, 40],
  [RequestStatus.APPROVED, 20],
  [RequestStatus.REJECTED, 30],
  [RequestStatus.CANCELLED, 30],
  [RequestStatus.CHECKED_OUT, 40],
  [RequestStatus.RETURNED, 130],
  [RequestStatus.EXPIRED, 10],
];

type Entry = Prisma.HistoryEntryCreateManyInput;

async function main() {
  const dbName = assertPerfDatabase(process.env.DATABASE_URL);
  const password = process.env.PERF_PASSWORD;
  if (!password || password.length < 8) throw new Error("perf-seed: set PERF_PASSWORD (at least 8 characters) in your shell.");

  const prisma = new PrismaClient();
  const now = Date.now();
  const at = (ms: number) => new Date(now + ms);
  try {
    // Empty tables, children first; TRUNCATE does not fire the history trigger (SDS 4.6).
    await prisma.$executeRawUnsafe(
      `TRUNCATE TABLE "history_entries", "loans", "request_lines", "borrow_requests", "units", "item_types", "categories", "sessions", "users" RESTART IDENTITY CASCADE`,
    );

    const passwordHash = await hashPassword(password, 10);
    const custodians = [];
    for (let i = 1; i <= 2; i++)
      custodians.push(
        await prisma.user.create({ data: { username: `perfcustodian${i}`, displayName: `Perf Custodian ${i}`, role: Role.CUSTODIAN, passwordHash } }),
      );
    const borrowers = [];
    for (let i = 1; i <= 40; i++) {
      const n = String(i).padStart(2, "0");
      borrowers.push(
        await prisma.user.create({ data: { username: `perfborrower${n}`, displayName: `Perf Borrower ${n}`, role: Role.BORROWER, passwordHash } }),
      );
    }

    const itemTypes: { id: number }[] = [];
    for (const [c, name] of CATEGORIES.entries()) {
      const category = await prisma.category.create({ data: { name, defaultMaxLoanDays: 14, defaultMaxQuantity: 3 } });
      for (let i = 0; i < 20; i++) {
        const n = c * 20 + i + 1;
        itemTypes.push(
          await prisma.itemType.create({
            data: {
              categoryId: category.id,
              name: `${WORDS[(n - 1) % WORDS.length]} ${String(n).padStart(3, "0")}`,
              description: "Performance data set (SR-03 3.2).",
              maxLoanDays: 14,
              maxQuantityPerRequest: 3,
            },
            select: { id: true },
          }),
        );
      }
    }

    // Units: 60 ON_LOAN (made with their checkouts below), 25 MAINTENANCE, 15 RETIRED, 400 AVAILABLE.
    let tag = 0;
    const nextTag = () => `KH-PRF-${String(++tag).padStart(4, "0")}`;
    const unitOf = (itemTypeId: number, status: UnitStatus) =>
      prisma.unit.create({ data: { itemTypeId, assetTag: nextTag(), status }, select: { id: true, itemTypeId: true } });
    const available: { id: number; itemTypeId: number }[] = [];
    const other: [UnitStatus, number][] = [
      [UnitStatus.MAINTENANCE, 25],
      [UnitStatus.RETIRED, 15],
    ];
    let k = 0;
    for (const [status, count] of other) for (let i = 0; i < count; i++) await unitOf(itemTypes[k++ % 120].id, status);
    for (let i = 0; i < 400; i++) available.push(await unitOf(itemTypes[i % 120].id, UnitStatus.AVAILABLE));

    const history: Entry[] = [];
    const user = (u: { id: number }) => ({ actorType: ActorType.USER, actorUserId: u.id });
    const request = (requestId: number, occurredAt: Date, actor: Pick<Entry, "actorType" | "actorUserId">, from: string | null, to: string, action = "STATUS_CHANGED", details?: Prisma.InputJsonValue): Entry => ({
      occurredAt,
      ...actor,
      entityType: HistoryEntity.REQUEST,
      requestId,
      action,
      fromStatus: from,
      toStatus: to,
      ...(details ? { details } : {}),
    });

    let r = 0;
    let checkedOut = 0;
    let approvedType = 0;
    for (const [status, count] of REQUESTS) {
      for (let i = 0; i < count; i++, r++) {
        const borrower = borrowers[r % borrowers.length];
        const custodian = custodians[r % custodians.length];
        const createdAt = at(-((r % 60) + 3) * DAY);
        const decidedAt = new Date(createdAt.getTime() + 2 * HOUR);
        let itemTypeId = itemTypes[(r * 7) % 120].id;
        let quantity = 1;
        if (status === RequestStatus.CHECKED_OUT) {
          quantity = checkedOut < 20 ? 2 : 1;
          itemTypeId = itemTypes[(checkedOut * 3) % 120].id;
        }
        // APPROVED requests are decided now, so their 48-hour window has not ended, each on its own item type.
        if (status === RequestStatus.APPROVED) itemTypeId = itemTypes[(approvedType++ * 5 + 1) % 120].id;
        const decided = status !== RequestStatus.PENDING && status !== RequestStatus.CANCELLED;
        const decisionTime = status === RequestStatus.APPROVED ? at(-HOUR) : decidedAt;

        const row = await prisma.borrowRequest.create({
          data: {
            borrowerId: borrower.id,
            status,
            createdAt,
            loanDays: 7,
            ...(decided ? { decidedById: custodian.id, decidedAt: decisionTime } : {}),
            ...(status === RequestStatus.REJECTED ? { rejectionReason: "No unit free that week." } : {}),
            lines: { create: { itemTypeId, quantity } },
          },
          include: { lines: true },
        });
        history.push(request(row.id, createdAt, user(borrower), null, RequestStatus.PENDING, "CREATED"));
        if (status === RequestStatus.CANCELLED)
          history.push(request(row.id, decidedAt, user(borrower), RequestStatus.PENDING, RequestStatus.CANCELLED));
        if (status === RequestStatus.REJECTED)
          history.push(request(row.id, decidedAt, user(custodian), RequestStatus.PENDING, RequestStatus.REJECTED, "STATUS_CHANGED", { reason: "No unit free that week." }));
        if (decided && status !== RequestStatus.REJECTED)
          history.push(request(row.id, decisionTime, user(custodian), RequestStatus.PENDING, RequestStatus.APPROVED));
        if (status === RequestStatus.EXPIRED)
          history.push(request(row.id, new Date(decidedAt.getTime() + 2 * DAY), { actorType: ActorType.SYSTEM, actorUserId: null }, RequestStatus.APPROVED, RequestStatus.EXPIRED));

        if (status === RequestStatus.CHECKED_OUT || status === RequestStatus.RETURNED) {
          const out = new Date(decidedAt.getTime() + HOUR);
          const returned = status === RequestStatus.RETURNED;
          // 10 of the CHECKED_OUT requests (single unit each) are overdue: 10 overdue ACTIVE loans.
          const overdue = !returned && checkedOut >= 30;
          const dueAt = returned ? new Date(out.getTime() + 7 * DAY) : overdue ? at(-2 * DAY) : at(7 * DAY);
          const units = [];
          for (let q = 0; q < quantity; q++)
            units.push(returned ? available[(r * 3 + q) % available.length] : await unitOf(itemTypeId, UnitStatus.ON_LOAN));
          history.push(request(row.id, out, user(custodian), RequestStatus.APPROVED, RequestStatus.CHECKED_OUT));
          for (const unit of units) {
            const loan = await prisma.loan.create({
              data: {
                requestLineId: row.lines[0].id,
                unitId: unit.id,
                status: returned ? LoanStatus.RETURNED : LoanStatus.ACTIVE,
                checkedOutAt: out,
                checkedOutById: custodian.id,
                dueAt,
                ...(returned
                  ? { returnedAt: new Date(out.getTime() + 3 * DAY), returnedById: custodian.id, returnCondition: ReturnCondition.GOOD }
                  : {}),
              },
            });
            const common = { occurredAt: out, ...user(custodian), requestId: row.id, unitId: unit.id };
            history.push({ ...common, entityType: HistoryEntity.UNIT, action: "STATUS_CHANGED", fromStatus: UnitStatus.AVAILABLE, toStatus: UnitStatus.ON_LOAN });
            history.push({ ...common, entityType: HistoryEntity.LOAN, loanId: loan.id, action: "CREATED", fromStatus: null, toStatus: LoanStatus.ACTIVE });
            if (returned) {
              const back = { ...common, occurredAt: loan.returnedAt! };
              history.push({ ...back, entityType: HistoryEntity.LOAN, loanId: loan.id, action: "STATUS_CHANGED", fromStatus: LoanStatus.ACTIVE, toStatus: LoanStatus.RETURNED, details: { condition: ReturnCondition.GOOD } });
              history.push({ ...back, entityType: HistoryEntity.UNIT, action: "STATUS_CHANGED", fromStatus: UnitStatus.ON_LOAN, toStatus: UnitStatus.AVAILABLE });
            }
          }
          if (returned) history.push(request(row.id, new Date(out.getTime() + 3 * DAY), user(custodian), RequestStatus.CHECKED_OUT, RequestStatus.RETURNED));
          if (!returned) checkedOut++;
        }
      }
    }
    await prisma.historyEntry.createMany({ data: history });

    const counts = await prisma.$queryRaw<{ name: string; n: number }[]>`
      SELECT 'units ' || status::text AS name, count(*)::int AS n FROM units GROUP BY status
      UNION ALL SELECT 'requests ' || status::text, count(*)::int FROM borrow_requests GROUP BY status
      UNION ALL SELECT 'loans ' || status::text, count(*)::int FROM loans GROUP BY status
      UNION ALL SELECT 'item types', count(*)::int FROM item_types
      UNION ALL SELECT 'users ' || role::text, count(*)::int FROM users GROUP BY role
      UNION ALL SELECT 'history entries', count(*)::int FROM history_entries
      ORDER BY 1`;
    console.log(`perf-seed: database "${dbName}" loaded.`);
    for (const c of counts) console.log(`  ${c.name}: ${c.n}`);
    console.log("  overdue ACTIVE loans:", await prisma.loan.count({ where: { status: LoanStatus.ACTIVE, dueAt: { lt: new Date() } } }));
    console.log("  accounts: perfborrower01 to perfborrower40, perfcustodian1 and perfcustodian2 (password: PERF_PASSWORD)");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
