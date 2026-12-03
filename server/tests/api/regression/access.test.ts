// TEST-166 to TEST-168 (AC-166 to AC-168): access regression over every route of routes.ts, and
// the guard of SR03-D4 (contract SR-03 3.5, SDS 7.1). Regression tests over existing behaviour:
// they are expected to pass; a failure is a defect (8.1).
import { ActorType, HistoryEntity } from "@prisma/client";
import type { Express } from "express";
import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createTestApp, prisma } from "../../helpers/app.js";
import { signIn } from "../../helpers/auth.js";
import { createActiveLoan, createCheckoutWorld } from "../../helpers/checkout.js";
import { resetDb } from "../../helpers/db.js";
import { createRequest, createUnit } from "../../helpers/factories.js";
import { ROUTES, routeKey, type Ids, type RouteRow } from "./routes.js";

const app = createTestApp();

beforeEach(async () => {
  await resetDb(prisma);
});

/**
 * One record of each kind (TEST-166): B1 owns a PENDING request and a CHECKED_OUT request with an
 * ACTIVE loan, and a history entry on each.
 */
async function world() {
  const w = await createCheckoutWorld(prisma);
  const unit = await createUnit(prisma, { itemTypeId: w.arduino.id });
  const pending = await createRequest(prisma, { borrowerId: w.b1.id, itemTypeId: w.esp32.id, quantity: 1, loanDays: 3 });
  const loaned = await createUnit(prisma, { itemTypeId: w.multimeter.id });
  const { request: out, loan } = await createActiveLoan(prisma, { borrowerId: w.b1.id, custodianId: w.c1.id, itemTypeId: w.multimeter.id, unitId: loaned.id });
  // Overdue, so B1's request is in a Custodian's ?overdue=true list (TEST-168 needs it in a list).
  await prisma.loan.update({ where: { id: loan.id }, data: { dueAt: new Date(Date.now() - 86_400_000) } });
  // History of B1's requests (the factories write none), so a Custodian's GET /history?borrowerId=
  // lists them and TEST-168 can show that B2's GET /history does not (F-13 3.3).
  const by = { actorType: ActorType.USER };
  await prisma.historyEntry.createMany({
    data: [
      { ...by, actorUserId: w.b1.id, entityType: HistoryEntity.REQUEST, requestId: pending.id, action: "CREATED", toStatus: "PENDING" },
      { ...by, actorUserId: w.c1.id, entityType: HistoryEntity.LOAN, requestId: out.id, loanId: loan.id, unitId: loaned.id, action: "CREATED", toStatus: "ACTIVE" },
    ],
  });
  const itemType = await prisma.itemType.findUniqueOrThrow({ where: { id: w.arduino.id } });
  const ids: Ids = {
    categoryId: itemType.categoryId,
    itemTypeId: w.arduino.id,
    unitId: unit.id,
    requestId: pending.id,
    lineId: pending.lines[0].id,
    loanId: loan.id,
    borrowerId: w.b1.id,
  };
  return { ...w, ids, pending, out, loan };
}

/** Sends the row's call with Content-Type: application/json (SDS 6.2), with or without a cookie. */
function call(row: RouteRow, ids: Ids, cookie?: string, url = row.url(ids)) {
  const path = `/api${url}`;
  const req =
    row.method === "GET" ? request(app).get(path) : row.method === "POST" ? request(app).post(path) : request(app).patch(path);
  if (cookie) req.set("Cookie", cookie);
  if (row.method === "GET") return req;
  return req.set("Content-Type", "application/json").send(row.body?.(ids) ?? {});
}

/** Every table except sessions (signing in writes there), as rows, for "nothing changed". */
async function snapshot() {
  const [users, categories, itemTypes, units, requests, lines, loans, history] = await Promise.all([
    prisma.user.findMany({ orderBy: { id: "asc" } }),
    prisma.category.findMany({ orderBy: { id: "asc" } }),
    prisma.itemType.findMany({ orderBy: { id: "asc" } }),
    prisma.unit.findMany({ orderBy: { id: "asc" } }),
    prisma.borrowRequest.findMany({ orderBy: { id: "asc" } }),
    prisma.requestLine.findMany({ orderBy: { id: "asc" } }),
    prisma.loan.findMany({ orderBy: { id: "asc" } }),
    prisma.historyEntry.count(),
  ]);
  return { users, categories, itemTypes, units, requests, lines, loans, history };
}

/** The routes registered on the Express app, as "METHOD /path" under /api (SR03-D4). */
function registeredRoutes(express: Express): string[] {
  const found: string[] = [];
  type Layer = { route?: { path: string; methods: Record<string, boolean> }; handle?: { stack?: Layer[] } };
  const walk = (stack: Layer[]) => {
    for (const layer of stack) {
      if (layer.route)
        for (const method of Object.keys(layer.route.methods)) found.push(`${method.toUpperCase()} ${layer.route.path}`);
      else if (layer.handle?.stack) walk(layer.handle.stack);
    }
  };
  walk((express as unknown as { _router: { stack: Layer[] } })._router.stack);
  return [...new Set(found)].sort();
}

const protectedRows = ROUTES.filter((r) => r.access !== "public");

describe("TEST-166 (AC-166): no session → 401 on every protected route; the route list is complete", () => {
  it("TEST-166: the guard finds every registered route in routes.ts, and no row that is not registered", () => {
    const listed = [...new Set(ROUTES.map(routeKey))].sort();
    expect(registeredRoutes(app)).toEqual(listed);
  });

  it(`TEST-166: ${protectedRows.length} protected calls without a cookie are 401 with only the error object`, async () => {
    const w = await world();
    for (const row of protectedRows) {
      const res = await call(row, w.ids);
      expect(res.status, row.url(w.ids)).toBe(401);
      expect(Object.keys(res.body), row.url(w.ids)).toEqual(["error"]);
      expect(res.body.error.code, row.url(w.ids)).toBe("UNAUTHENTICATED");
    }
  });
});

describe("TEST-167 (AC-167): the wrong role → 403 and nothing changes", () => {
  it("TEST-167: every Custodian route as a Borrower and every Borrower route as a Custodian", async () => {
    const w = await world();
    const borrower = await signIn(app, "borrower1");
    const custodian = await signIn(app, "custodian1");
    const before = await snapshot();

    const rows = ROUTES.filter((r) => r.access === "custodian" || r.access === "borrower");
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      const res = await call(row, w.ids, row.access === "custodian" ? borrower : custodian);
      expect(res.status, `${row.method} ${row.url(w.ids)}`).toBe(403);
      expect(res.body.error.code).toBe("FORBIDDEN");
    }
    expect(await snapshot()).toEqual(before);
  });
});

describe("TEST-168 (AC-168): another Borrower's records", () => {
  it("TEST-168: B2 gets 404 on B1's request and never sees B1's records in a list (requests, overdue, loans, history); nothing changes", async () => {
    const w = await world();
    const b2 = await signIn(app, "borrower2");
    const custodian = await signIn(app, "custodian1");
    const before = await snapshot();
    const b1Requests = [w.pending.id, w.out.id];

    for (const row of ROUTES.filter((r) => r.owned === "record")) {
      for (const requestId of b1Requests) {
        const ids = { ...w.ids, requestId };
        const res = await call(row, ids, b2);
        expect(res.status, `${row.method} ${row.url(ids)}`).toBe(404);
        expect(res.body.error.code).toBe("NOT_FOUND");
        // None of B1's request in the body.
        expect(JSON.stringify(res.body)).not.toMatch(/borrower1|Borrower One|Arduino|ESP32|multimeter/i);
      }
    }

    for (const row of ROUTES.filter((r) => r.owned === "list")) {
      const label = row.url(w.ids);
      expect(row.requestIdsIn, `${label} names how to read its request IDs`).toBeDefined();
      // The same list as a Custodian holds B1's records, so their absence for B2 means something.
      const all = await call(row, w.ids, custodian, row.custodianUrl?.(w.ids));
      expect(all.status, label).toBe(200);
      expect(row.requestIdsIn!(all.body).some((id) => b1Requests.includes(id)), `Custodian ${label}`).toBe(true);

      const own = await call(row, w.ids, b2);
      expect(own.status, label).toBe(200);
      expect(row.requestIdsIn!(own.body).filter((id) => b1Requests.includes(id)), `B2 ${label}`).toEqual([]);
      expect(JSON.stringify(own.body), `B2 ${label}`).not.toMatch(/borrower1|Borrower One/);
    }

    expect(await snapshot()).toEqual(before);
  });
});
