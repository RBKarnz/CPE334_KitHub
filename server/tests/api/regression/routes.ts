// Every API route, once (contract SR-03 3.5, SR03-D4): method, path as registered, who may call it
// (SDS 7.1), whether it acts on or lists a Borrower's own records, and a valid example body. The
// guard in access.test.ts fails when a registered route is missing here, so a new endpoint cannot
// skip the access suite.

export type Access = "public" | "signed-in" | "borrower" | "custodian";

/** The records an example call refers to. */
export interface Ids {
  categoryId: number;
  itemTypeId: number;
  unitId: number;
  requestId: number;
  lineId: number;
  loanId: number;
  /** The Borrower who owns requestId (B1), for a Custodian's GET /history?borrowerId= (F-13). */
  borrowerId: number;
}

export interface RouteRow {
  method: "GET" | "POST" | "PATCH";
  /** The Express path as registered under /api. */
  path: string;
  access: Access;
  /** A concrete URL under /api for the example records. */
  url: (ids: Ids) => string;
  /** A body that passes the schema, so a refusal comes from access, not from validation. */
  body?: (ids: Ids) => object;
  /**
   * Borrower-owned records (AC-168): "record" acts on one request of a Borrower, which another
   * Borrower must get as 404; "list" returns records, from which another Borrower's are left out.
   */
  owned?: "record" | "list";
  /** For a "list" row: the request IDs its items (or history entries) belong to. */
  requestIdsIn?: (body: ListBody) => number[];
  /**
   * For a "list" row whose Custodian call needs its own URL (GET /history takes borrowerId from a
   * Custodian and refuses it from a Borrower, F13-D3). Without it the Custodian calls `url`.
   */
  custodianUrl?: (ids: Ids) => string;
}

/** A list response: `items` (requests, loans) or `entries` (GET /history, contract F-13 5.2). */
type ListBody = { items?: unknown[]; entries?: unknown[] };

const itemIds = (body: ListBody) => ((body.items ?? []) as { id: number }[]).map((i) => i.id);
/** History entries carry `request: { id } | null` (contract F-13 3.4); entries without a request are skipped. */
const historyRequestIds = (body: ListBody) =>
  ((body.entries ?? []) as { request: { id: number } | null }[]).flatMap((i) => (i.request ? [i.request.id] : []));
const loanRequestIds = (body: ListBody) => ((body.items ?? []) as { request: { id: number } }[]).map((i) => i.request.id);

const id = (n: number) => String(n);

export const ROUTES: RouteRow[] = [
  // Health and session (SDS 7.1: public).
  { method: "GET", path: "/health", access: "public", url: () => "/health" },
  { method: "GET", path: "/ready", access: "public", url: () => "/ready" },
  { method: "POST", path: "/auth/login", access: "public", url: () => "/auth/login", body: () => ({ username: "nobody", password: "x" }) },
  { method: "POST", path: "/auth/logout", access: "public", url: () => "/auth/logout", body: () => ({}) },
  { method: "GET", path: "/auth/me", access: "signed-in", url: () => "/auth/me" },

  // Catalog (F-02, F-04, F-09, F-12).
  { method: "GET", path: "/categories", access: "signed-in", url: () => "/categories" },
  { method: "GET", path: "/item-types", access: "signed-in", url: () => "/item-types" },
  { method: "GET", path: "/item-types/:id", access: "signed-in", url: (i) => `/item-types/${id(i.itemTypeId)}` },
  {
    method: "POST",
    path: "/categories",
    access: "custodian",
    url: () => "/categories",
    body: () => ({ name: "Regression category", defaultMaxLoanDays: 7, defaultMaxQuantity: 2 }),
  },
  { method: "PATCH", path: "/categories/:id", access: "custodian", url: (i) => `/categories/${id(i.categoryId)}`, body: () => ({ name: "Renamed" }) },
  {
    method: "POST",
    path: "/item-types",
    access: "custodian",
    url: () => "/item-types",
    body: (i) => ({ categoryId: i.categoryId, name: "Regression item type" }),
  },
  { method: "PATCH", path: "/item-types/:id", access: "custodian", url: (i) => `/item-types/${id(i.itemTypeId)}`, body: () => ({ name: "Renamed" }) },

  // Units (F-03, F-09).
  { method: "GET", path: "/item-types/:id/units", access: "custodian", url: (i) => `/item-types/${id(i.itemTypeId)}/units` },
  { method: "GET", path: "/item-types/:id/due-date-preview", access: "custodian", url: (i) => `/item-types/${id(i.itemTypeId)}/due-date-preview` },
  { method: "POST", path: "/item-types/:id/units", access: "custodian", url: (i) => `/item-types/${id(i.itemTypeId)}/units`, body: () => ({ assetTag: "KH-REG-0001" }) },
  { method: "POST", path: "/units/:id/repair", access: "custodian", url: (i) => `/units/${id(i.unitId)}/repair`, body: () => ({}) },
  { method: "POST", path: "/units/:id/retire", access: "custodian", url: (i) => `/units/${id(i.unitId)}/retire`, body: () => ({}) },

  // Requests (F-02, F-04 to F-06, F-10, F-11).
  { method: "GET", path: "/requests", access: "signed-in", url: () => "/requests", owned: "list", requestIdsIn: itemIds },
  { method: "GET", path: "/requests", access: "signed-in", url: () => "/requests?overdue=true", owned: "list", requestIdsIn: itemIds },
  { method: "GET", path: "/requests/:id", access: "signed-in", url: (i) => `/requests/${id(i.requestId)}`, owned: "record" },
  {
    method: "POST",
    path: "/requests",
    access: "borrower",
    url: () => "/requests",
    body: (i) => ({ lines: [{ itemTypeId: i.itemTypeId, quantity: 1 }], loanDays: 1 }),
  },
  {
    method: "PATCH",
    path: "/requests/:id",
    access: "borrower",
    url: (i) => `/requests/${id(i.requestId)}`,
    body: (i) => ({ lines: [{ itemTypeId: i.itemTypeId, quantity: 1 }], loanDays: 2 }),
    owned: "record",
  },
  { method: "POST", path: "/requests/:id/cancel", access: "borrower", url: (i) => `/requests/${id(i.requestId)}/cancel`, body: () => ({}), owned: "record" },
  { method: "POST", path: "/requests/:id/approve", access: "custodian", url: (i) => `/requests/${id(i.requestId)}/approve`, body: () => ({}) },
  { method: "POST", path: "/requests/:id/reject", access: "custodian", url: (i) => `/requests/${id(i.requestId)}/reject`, body: () => ({ reason: "Regression." }) },

  // Loans and returns (F-07, F-08).
  {
    method: "POST",
    path: "/requests/:id/checkout",
    access: "custodian",
    url: (i) => `/requests/${id(i.requestId)}/checkout`,
    body: (i) => ({ units: [{ lineId: i.lineId, unitId: i.unitId }] }),
  },
  { method: "GET", path: "/loans", access: "signed-in", url: () => "/loans", owned: "list", requestIdsIn: loanRequestIds },
  {
    method: "POST",
    path: "/requests/:id/return",
    access: "custodian",
    url: (i) => `/requests/${id(i.requestId)}/return`,
    body: (i) => ({ loans: [{ loanId: i.loanId, condition: "GOOD" }] }),
  },
  { method: "POST", path: "/loans/:id/return", access: "custodian", url: (i) => `/loans/${id(i.loanId)}/return`, body: () => ({ condition: "GOOD" }) },

  // History (F-13).
  { method: "GET", path: "/units/:id/history", access: "custodian", url: (i) => `/units/${id(i.unitId)}/history` },
  {
    method: "GET",
    path: "/history",
    access: "signed-in",
    url: () => "/history",
    custodianUrl: (i) => `/history?borrowerId=${id(i.borrowerId)}`,
    owned: "list",
    requestIdsIn: historyRequestIds,
  },

  // Reports (F-14).
  { method: "GET", path: "/reports/inventory", access: "custodian", url: () => "/reports/inventory" },
];

/** "GET /requests/:id": the key the guard compares with the registered routes. */
export const routeKey = (r: Pick<RouteRow, "method" | "path">) => `${r.method} ${r.path}`;
