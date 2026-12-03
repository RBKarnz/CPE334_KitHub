// TEST-156 (AC-156) and TEST-157 (AC-157): the History page (/history) for a Borrower and for a
// Custodian with ?borrowerId=, the unit history page (/units/:id/history) and the links to them
// (contract F-13 4.2 to 4.4, F13-D2, F13-D6, F13-D7). The app is rendered with fetch stubbed, so
// this file imports no page or API module that F-13 adds and its RED run fails on assertions.
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import { errorBody, stubFetch, type FetchStub, type Reply } from "./fetch-stub";
import { borrower, custodian, deferred } from "./render";

const b1 = { id: 3, username: "borrower1", displayName: "Borrower One" };
const b2 = { id: 4, username: "borrower2", displayName: "Borrower Two" };
const c1 = { id: 1, username: "custodian1", displayName: "Custodian One" };
const c2 = { id: 2, username: "custodian2", displayName: "Custodian Two" };

const arduino = { id: 5, name: "Arduino Uno R3" };
const loanOf = (id: number, assetTag: string, returnCondition: string | null = null) => ({
  id,
  unit: { id: 7, assetTag },
  itemType: arduino,
  returnCondition,
});

let nextId = 100;
/** One history item of contract 3.4; `minute` sets the time on 6 Nov 2026 from 14:00 ICT. */
function item(
  minute: number,
  entityType: "REQUEST" | "UNIT" | "LOAN",
  action: string,
  options: {
    from?: string | null;
    to?: string | null;
    details?: unknown;
    by?: typeof b1 | null;
    role?: "BORROWER" | "CUSTODIAN" | null;
    request?: number | null;
    loan?: ReturnType<typeof loanOf> | null;
  } = {},
) {
  const role = options.role === undefined ? (options.by === null ? null : "BORROWER") : options.role;
  return {
    id: nextId++,
    occurredAt: new Date(Date.UTC(2026, 10, 6, 7, minute)).toISOString(),
    actorType: role === null ? "SYSTEM" : "USER",
    actorRole: role,
    actor: options.by === undefined ? b1 : options.by,
    entityType,
    action,
    fromStatus: options.from ?? null,
    toStatus: options.to ?? null,
    details: options.details ?? null,
    request: options.request === undefined ? { id: 12 } : options.request === null ? null : { id: options.request },
    loan: options.loan ?? null,
  };
}

// B1's own history (Borrower view): one entry of each REQUEST and LOAN row of 4.4, newest first.
const custodianHidden = { by: null, role: "CUSTODIAN" as const };
const borrowerEntries = [
  item(59, "REQUEST", "STATUS_CHANGED", { from: "APPROVED", to: "EXPIRED", by: null, role: null, request: 15 }),
  item(50, "LOAN", "STATUS_CHANGED", { from: "ACTIVE", to: "RETURNED", details: { condition: "DAMAGED" }, ...custodianHidden, loan: loanOf(31, "KH-ARD-0008", "DAMAGED") }),
  item(49, "REQUEST", "STATUS_CHANGED", { from: "CHECKED_OUT", to: "RETURNED", ...custodianHidden }),
  item(48, "LOAN", "STATUS_CHANGED", { from: "ACTIVE", to: "RETURNED", details: { condition: "GOOD" }, ...custodianHidden, loan: loanOf(30, "KH-ARD-0007", "GOOD") }),
  item(40, "LOAN", "CREATED", { to: "ACTIVE", ...custodianHidden, loan: loanOf(30, "KH-ARD-0007") }),
  item(40, "REQUEST", "STATUS_CHANGED", { from: "APPROVED", to: "CHECKED_OUT", ...custodianHidden }),
  item(30, "REQUEST", "STATUS_CHANGED", { from: "PENDING", to: "APPROVED", ...custodianHidden }),
  item(20, "REQUEST", "STATUS_CHANGED", { from: "PENDING", to: "CANCELLED", request: 14 }),
  item(15, "REQUEST", "STATUS_CHANGED", { from: "PENDING", to: "REJECTED", details: { reason: "Out of stock this week" }, ...custodianHidden, request: 13 }),
  item(10, "REQUEST", "EDITED", { details: { before: {}, after: {} } }),
  item(0, "REQUEST", "CREATED", { to: "PENDING" }),
];

const SENTENCES = [
  "Expired: not picked up within 48 hours",
  "KH-ARD-0008 returned, damaged",
  "All units returned",
  "KH-ARD-0007 returned, good",
  "KH-ARD-0007 (Arduino Uno R3) lent",
  "Checked out",
  "Approved",
  "Cancelled",
  "Rejected: Out of stock this week",
  "Request edited",
  "Request created",
];

// Unit 7 (KH-ARD-0007) as the Custodian sees it: two loans and five entries, newest first.
const unitHistory = {
  unit: { id: 7, assetTag: "KH-ARD-0007", status: "MAINTENANCE", itemType: arduino },
  loans: [
    {
      id: 32,
      status: "RETURNED",
      request: { id: 16 },
      borrower: b2,
      checkedOutAt: "2026-11-20T03:00:00.000Z",
      checkedOutBy: c2,
      dueAt: "2026-11-23T10:00:00.000Z",
      returnedAt: "2026-11-23T08:00:00.000Z",
      returnedBy: c1,
      returnCondition: "DAMAGED",
    },
    {
      id: 30,
      status: "RETURNED",
      request: { id: 12 },
      borrower: b1,
      checkedOutAt: "2026-11-06T07:40:00.000Z",
      checkedOutBy: c1,
      dueAt: "2026-11-09T10:00:00.000Z",
      returnedAt: "2026-11-06T07:48:00.000Z",
      returnedBy: c2,
      returnCondition: "GOOD",
    },
  ],
  entries: [
    item(55, "UNIT", "STATUS_CHANGED", { from: "ON_LOAN", to: "MAINTENANCE", by: c1, role: "CUSTODIAN", request: 16 }),
    item(54, "LOAN", "STATUS_CHANGED", { from: "ACTIVE", to: "RETURNED", by: c1, role: "CUSTODIAN", request: 16, loan: loanOf(32, "KH-ARD-0007", "DAMAGED") }),
    item(48, "UNIT", "STATUS_CHANGED", { from: "ON_LOAN", to: "AVAILABLE", by: c2, role: "CUSTODIAN" }),
    item(40, "UNIT", "STATUS_CHANGED", { from: "AVAILABLE", to: "ON_LOAN", by: c1, role: "CUSTODIAN" }),
    item(1, "UNIT", "CREATED", { to: "AVAILABLE", by: c1, role: "CUSTODIAN", request: null }),
  ],
};

let stub: FetchStub;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-07T11:00:00.000Z"));
  stub = stubFetch();
});
// Unmount first, then remove the stub: a page still mounted must never call a removed stub.
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function open(user: typeof custodian, at: string, routes: Record<string, Reply[]> = {}) {
  stub.routes["GET /api/auth/me"] = [{ status: 200, body: { user } }];
  Object.assign(stub.routes, routes);
  render(
    <MemoryRouter initialEntries={[at]}>
      <App />
    </MemoryRouter>,
  );
}
const nav = () => screen.getByRole("navigation", { name: "Main" });
const main = () => screen.getByRole("main");
/** The body rows of the table that follows the heading `name`. */
const rowsUnder = (name: string) => {
  const section = screen.getByRole("heading", { name }).closest("section")!;
  return within(section).getAllByRole("row").slice(1);
};

const MINE = "GET /api/history";

describe("TEST-156 (AC-156): a Borrower's History page", () => {
  it("TEST-156 (a): the nav has History; My history lists each event sentence, the request link and You, A Custodian, System", async () => {
    open(borrower, "/catalog", {
      "GET /api/categories": [{ status: 200, body: { items: [] } }],
      [MINE]: [{ status: 200, body: { borrower: b1, entries: borrowerEntries } }],
    });
    fireEvent.click(await within(await screen.findByRole("navigation", { name: "Main" })).findByRole("link", { name: "History" }));

    expect(await screen.findByRole("heading", { name: "My history", level: 1 })).toBeInTheDocument();
    const rows = within(main()).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(SENTENCES.length);
    rows.forEach((row, i) => expect(within(row).getByRole("cell", { name: SENTENCES[i] })).toBeInTheDocument());

    // Time, Event, Request, By (4.2).
    expect(within(rows[10]).getByText("6 Nov 2026, 14:00")).toBeInTheDocument();
    expect(within(rows[10]).getByRole("link", { name: "Request #12" })).toHaveAttribute("href", "/requests/12");
    expect(within(rows[0]).getByRole("link", { name: "Request #15" })).toHaveAttribute("href", "/requests/15");
    expect(within(rows[10]).getByRole("cell", { name: "You" })).toBeInTheDocument();
    expect(within(rows[6]).getByRole("cell", { name: "A Custodian" })).toBeInTheDocument();
    expect(within(rows[0]).getByRole("cell", { name: "System" })).toBeInTheDocument();
    expect(within(main()).queryByText(/Custodian One|custodian1/)).not.toBeInTheDocument();
    expect(stub.calls.filter((c) => c === MINE)).toHaveLength(1);
  });

  it("TEST-156 (b): no entry shows Nothing has happened yet. with a link to the catalog", async () => {
    open(borrower, "/history", { [MINE]: [{ status: 200, body: { borrower: b1, entries: [] } }] });
    expect(await screen.findByText("Nothing has happened yet.")).toBeInTheDocument();
    expect(within(main()).getByRole("link", { name: /catalog/i })).toHaveAttribute("href", "/catalog");
  });

  it("TEST-156 (c): Loading…, a failed call shows the message and Try again calls once more", async () => {
    const slow = deferred<{ status: number; body?: unknown }>();
    open(borrower, "/history", {
      [MINE]: [slow.promise, { status: 200, body: { borrower: b1, entries: borrowerEntries.slice(-1) } }],
    });
    await screen.findByRole("link", { name: "History" });
    expect(within(main()).getByText("Loading…")).toBeInTheDocument();
    await act(async () => slow.resolve({ status: 500, body: errorBody("INTERNAL_ERROR", "Something went wrong.") }));

    expect(await screen.findByText("Something went wrong.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("cell", { name: "Request created" })).toBeInTheDocument();
    expect(stub.calls.filter((c) => c === MINE)).toHaveLength(2);
  });
});

describe("TEST-157 (AC-157): Custodian history pages and the links to them", () => {
  it("TEST-157 (a): /units/7/history shows the unit header, Loans newest first and History with names", async () => {
    open(custodian, "/units/7/history", { "GET /api/units/7/history": [{ status: 200, body: unitHistory }] });

    const heading = await screen.findByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent("KH-ARD-0007");
    expect(within(main()).getByText("Arduino Uno R3")).toBeInTheDocument();
    expect(within(heading.closest("header") ?? main()).getByText("Maintenance")).toBeInTheDocument();

    const loans = rowsUnder("Loans");
    expect(loans).toHaveLength(2);
    expect(within(loans[0]).getByRole("link", { name: "Request #16" })).toHaveAttribute("href", "/requests/16");
    expect(loans[0]).toHaveTextContent("Borrower Two");
    expect(loans[0]).toHaveTextContent("20 Nov 2026, 10:00");
    expect(loans[0]).toHaveTextContent("Damaged");
    expect(within(loans[1]).getByRole("link", { name: "Request #12" })).toBeInTheDocument();
    expect(loans[1]).toHaveTextContent("Borrower One");
    expect(loans[1]).toHaveTextContent("Good");

    const history = rowsUnder("History");
    expect(history).toHaveLength(5);
    expect(within(history[0]).getByRole("cell", { name: "On loan → Maintenance" })).toBeInTheDocument();
    expect(within(history[0]).getByRole("cell", { name: "Custodian One" })).toBeInTheDocument();
    expect(within(history[1]).getByRole("cell", { name: "KH-ARD-0007 returned, damaged" })).toBeInTheDocument();
    expect(within(history[2]).getByRole("cell", { name: "On loan → Available" })).toBeInTheDocument();
    expect(within(history[2]).getByRole("cell", { name: "Custodian Two" })).toBeInTheDocument();
    expect(within(history[4]).getByRole("cell", { name: "Unit added" })).toBeInTheDocument();
  });

  it("TEST-157 (a): an ACTIVE loan's Condition says Not returned yet, never an empty cell", async () => {
    const active = {
      ...unitHistory.loans[1],
      id: 33,
      status: "ACTIVE",
      request: { id: 18 },
      checkedOutAt: "2026-12-01T03:00:00.000Z",
      dueAt: "2026-12-04T10:00:00.000Z",
      returnedAt: null,
      returnedBy: null,
      returnCondition: null,
    };
    open(custodian, "/units/7/history", {
      "GET /api/units/7/history": [
        { status: 200, body: { ...unitHistory, unit: { ...unitHistory.unit, status: "ON_LOAN" }, loans: [active, ...unitHistory.loans] } },
      ],
    });
    await screen.findByRole("heading", { level: 1 });
    const loans = rowsUnder("Loans");
    expect(loans).toHaveLength(3);
    const cells = within(loans[0]).getAllByRole("cell");
    expect(cells.at(-2)).toHaveTextContent(/^On loan$/);
    expect(cells.at(-1)).toHaveTextContent(/^Not returned yet$/);
    // A returned loan still shows its condition.
    expect(within(loans[1]).getAllByRole("cell").at(-1)).toHaveTextContent(/^Damaged$/);
  });

  it("TEST-157 (a): the empty tables say No loans yet. and No history yet.", async () => {
    open(custodian, "/units/7/history", {
      "GET /api/units/7/history": [{ status: 200, body: { unit: { ...unitHistory.unit, status: "AVAILABLE" }, loans: [], entries: [] } }],
    });
    expect(await screen.findByText("No loans yet.")).toBeInTheDocument();
    expect(screen.getByText("No history yet.")).toBeInTheDocument();
  });

  it("TEST-157 (a): an unknown unit shows the API message with Try again", async () => {
    open(custodian, "/units/99/history", {
      "GET /api/units/99/history": [{ status: 404, body: errorBody("NOT_FOUND", "Unit 99 does not exist.") }],
    });
    expect(await screen.findByText("Unit 99 does not exist.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });

  it("TEST-157 (b): /history?borrowerId=3 is the History of Borrower One (borrower1), with Custodian names", async () => {
    const custodianView = borrowerEntries.map((x) => (x.actorRole === "CUSTODIAN" ? { ...x, actor: c1 } : x));
    open(custodian, "/history?borrowerId=3", {
      "GET /api/history?borrowerId=3": [{ status: 200, body: { borrower: b1, entries: custodianView } }],
    });
    expect(await screen.findByRole("heading", { name: "History of Borrower One (borrower1)", level: 1 })).toBeInTheDocument();
    const rows = within(main()).getAllByRole("row").slice(1);
    expect(within(rows[6]).getByRole("cell", { name: "Custodian One" })).toBeInTheDocument();
    expect(within(rows[10]).getByRole("cell", { name: "Borrower One" })).toBeInTheDocument();
    expect(within(rows[0]).getByRole("cell", { name: "System" })).toBeInTheDocument();
  });

  it("TEST-157 (c): /history without borrowerId shows the F13-D7 message, a link to All requests and makes no call", async () => {
    open(custodian, "/history");
    expect(await within(await screen.findByRole("main")).findByText("Open a Borrower's history from one of their requests.")).toBeInTheDocument();
    expect(within(main()).getByRole("link", { name: "All requests" })).toHaveAttribute("href", "/requests");
    expect(within(nav()).getByRole("link", { name: "History" })).toHaveAttribute("href", "/history");
    expect(stub.calls.filter((c) => c.includes("/api/history"))).toHaveLength(0);
  });

  it("TEST-157 (d): a Borrower opening /units/7/history sees Forbidden and no call is made", async () => {
    open(borrower, "/units/7/history");
    expect(await screen.findByText("Forbidden")).toBeInTheDocument();
    expect(stub.calls.filter((c) => c.includes("/history"))).toHaveLength(0);
  });

  it("TEST-157 (e): on the Custodian request detail the asset tag links to the unit history and the Borrower to theirs", async () => {
    const detail = {
      id: 12,
      status: "RETURNED",
      createdAt: "2026-11-06T07:00:00.000Z",
      loanDays: 3,
      decidedAt: "2026-11-06T07:30:00.000Z",
      decidedBy: c1,
      rejectionReason: null,
      dueAt: null,
      overdue: false,
      borrower: b1,
      history: [],
      lines: [
        {
          id: 120,
          itemType: arduino,
          quantity: 1,
          loans: [
            {
              id: 30,
              status: "RETURNED",
              unit: { id: 7, assetTag: "KH-ARD-0007" },
              checkedOutAt: "2026-11-06T07:40:00.000Z",
              dueAt: "2026-11-09T10:00:00.000Z",
              returnedAt: "2026-11-06T07:48:00.000Z",
              returnCondition: "GOOD",
            },
          ],
        },
      ],
    };
    open(custodian, "/requests/12", { "GET /api/requests/12": [{ status: 200, body: detail }] });
    expect(await screen.findByRole("link", { name: "KH-ARD-0007" })).toHaveAttribute("href", "/units/7/history");
    expect(screen.getByRole("link", { name: "Borrower One (borrower1)" })).toHaveAttribute("href", "/history?borrowerId=3");
  });

  it("TEST-157 (a): each unit row of Manage catalog links to its history", async () => {
    const multimeter = { id: 9, name: "Digital multimeter", description: "", isKit: false, maxLoanDays: 3, maxQuantityPerRequest: 1, availableCount: 1 };
    open(custodian, "/manage/item-types/9", {
      "GET /api/categories": [{ status: 200, body: { items: [{ id: 2, name: "Instruments", description: null, defaultMaxLoanDays: 3, defaultMaxQuantity: 1, itemTypes: [multimeter] }] } }],
      "GET /api/item-types/9/units": [{ status: 200, body: { items: [{ id: 41, assetTag: "KH-DMM-0001", status: "AVAILABLE" }] } }],
    });
    const row = await screen.findByRole("row", { name: /KH-DMM-0001/ });
    expect(within(row).getByRole("link", { name: "History of KH-DMM-0001" })).toHaveAttribute("href", "/units/41/history");
  });
});
