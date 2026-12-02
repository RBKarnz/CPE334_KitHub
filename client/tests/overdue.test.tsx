// TEST-140 (AC-140): the "Overdue" marker on My requests, request detail and All requests, and the
// Custodian Overdue page /overdue (contract F-11 4.2 to 4.4, F11-D9). The app is rendered with fetch
// stubbed, so this file imports no page or API module that AC-140 adds and its RED run fails on
// assertions. Only JavaScript Date is faked (contract F-11 8.1).
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import type { BorrowRequest } from "../src/api/requests";
import { errorBody, stubFetch, type FetchStub, type Reply } from "./fetch-stub";
import { deferred } from "./render";

const borrower = { id: 3, username: "borrower1", displayName: "Borrower One", role: "BORROWER" };
const custodian = { id: 1, username: "custodian1", displayName: "Custodian One", role: "CUSTODIAN" };
const borrowerTwo = { id: 4, username: "borrower2", displayName: "Borrower Two" };

// Mon 7 Dec 2026, 18:00 ICT.
const NOW = new Date("2026-12-07T11:00:00.000Z");
const DUE_FRI = "2026-12-04T10:00:00.000Z"; // Fri 4 Dec 17:00 ICT: 3 days overdue
const DUE_SUN = "2026-12-06T10:00:00.000Z"; // 6 Dec 17:00 ICT: 1 day overdue
const DUE_TODAY = "2026-12-07T10:00:00.000Z"; // today 17:00 ICT: "Overdue since 17:00 today"
const DUE_LATER = "2026-12-10T10:00:00.000Z"; // not overdue

/** A CHECKED_OUT request with one ACTIVE loan per [assetTag, item type]. */
function checkedOut(
  id: number,
  dueAt: string,
  overdue: boolean,
  units: [string, string][],
  owner: { id: number; username: string; displayName: string } = borrower,
): BorrowRequest & { overdue: boolean } {
  return {
    id,
    status: "CHECKED_OUT",
    createdAt: "2026-11-30T03:00:00.000Z",
    loanDays: 3,
    decidedAt: "2026-11-30T03:30:00.000Z",
    rejectionReason: null,
    dueAt,
    overdue,
    borrower: { id: owner.id, username: owner.username, displayName: owner.displayName },
    lines: units.map(([assetTag, name], i) => ({
      id: id * 10 + i,
      itemType: { id: 100 + i, name },
      quantity: 1,
      loans: [
        {
          id: id * 100 + i,
          status: "ACTIVE" as const,
          unit: { id: id * 1000 + i, assetTag },
          checkedOutAt: "2026-11-30T04:00:00.000Z",
          dueAt,
          returnedAt: null,
          returnCondition: null,
        },
      ],
    })),
  };
}

const r21 = checkedOut(21, DUE_FRI, true, [
  ["KH-ARD-0007", "Arduino Uno R3"],
  ["KH-SR04-0003", "HC-SR04 ultrasonic sensor"],
]);
const r23 = checkedOut(23, DUE_LATER, false, [["KH-ARD-0002", "Arduino Uno R3"]]);
const r24 = checkedOut(24, DUE_SUN, true, [["KH-RPI-0001", "Raspberry Pi 4"]], borrowerTwo);
const r22 = checkedOut(22, DUE_TODAY, true, [["KH-DMM-0004", "Digital multimeter"]], borrowerTwo);

const OVERDUE = "GET /api/requests?overdue=true";

let stub: FetchStub;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  stub = stubFetch();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function open(user: typeof custodian, at: string, routes: Record<string, Reply[]>) {
  stub.routes["GET /api/auth/me"] = [{ status: 200, body: { user } }];
  Object.assign(stub.routes, routes);
  render(
    <MemoryRouter initialEntries={[at]}>
      <App />
    </MemoryRouter>,
  );
}
const overdueCalls = () => stub.calls.filter((c) => c === OVERDUE).length;
const main = () => screen.getByRole("main");

describe("TEST-140 (AC-140): Overdue marker and Overdue page", () => {
  it("TEST-140 (a): My requests marks only the overdue request", async () => {
    open(borrower, "/requests", { "GET /api/requests": [{ status: 200, body: { items: [r23, r21] } }] });

    const overdueRow = await screen.findByRole("link", { name: /Request #21/ });
    expect(overdueRow).toHaveTextContent("Checked out");
    expect(within(overdueRow).getByText("Overdue")).toBeInTheDocument();
    const otherRow = screen.getByRole("link", { name: /Request #23/ });
    expect(otherRow).toHaveTextContent("Checked out");
    expect(within(otherRow).queryByText("Overdue")).not.toBeInTheDocument();
  });

  it("TEST-140 (a): request detail's due line ends with · Overdue only when overdue", async () => {
    open(borrower, "/requests/21", { "GET /api/requests/21": [{ status: 200, body: r21 }] });
    expect(await screen.findByText("Due 4 Dec 2026, 17:00 · Overdue")).toBeInTheDocument();
  });

  it("TEST-140 (a): a request that is not overdue keeps the plain due line", async () => {
    open(borrower, "/requests/23", { "GET /api/requests/23": [{ status: 200, body: r23 }] });
    expect(await screen.findByText("Due 10 Dec 2026, 17:00")).toBeInTheDocument();
    expect(within(main()).queryByText(/Overdue/)).not.toBeInTheDocument();
  });

  it("TEST-140 (b): All requests marks only the overdue request", async () => {
    open(custodian, "/requests", { "GET /api/requests": [{ status: 200, body: { items: [r21, r23] } }] });

    const row21 = (await screen.findByRole("link", { name: "#21" })).closest("tr")!;
    expect(within(row21).getByText("Overdue")).toBeInTheDocument();
    expect(within(row21).getByText("Checked out")).toBeInTheDocument();
    const row23 = screen.getByRole("link", { name: "#23" }).closest("tr")!;
    expect(within(row23).queryByText("Overdue")).not.toBeInTheDocument();
  });

  it("TEST-140 (c): the Overdue page lists each request with Borrower, units, due date and days overdue, in API order", async () => {
    open(custodian, "/overdue", { [OVERDUE]: [{ status: 200, body: { items: [r21, r24, r22] } }] });

    expect(await screen.findByRole("heading", { name: "Overdue" })).toBeInTheDocument();
    const link21 = await screen.findByRole("link", { name: "#21" });
    expect(link21).toHaveAttribute("href", "/requests/21");

    const rows = within(main()).getAllByRole("row").slice(1);
    expect(rows.map((tr) => within(tr).getAllByRole("link")[0].textContent)).toEqual(["#21", "#24", "#22"]);

    const [row21, row24, row22] = rows;
    expect(row21).toHaveTextContent("Borrower One (borrower1)");
    expect(row21).toHaveTextContent("KH-ARD-0007");
    expect(row21).toHaveTextContent("Arduino Uno R3");
    expect(row21).toHaveTextContent("KH-SR04-0003");
    expect(row21).toHaveTextContent("HC-SR04 ultrasonic sensor");
    expect(row21).toHaveTextContent("4 Dec 2026, 17:00");
    expect(row21).toHaveTextContent("3 days overdue");
    expect(row24).toHaveTextContent("Borrower Two (borrower2)");
    expect(row24).toHaveTextContent("1 day overdue");
    expect(row22).toHaveTextContent("7 Dec 2026, 17:00");
    expect(row22).toHaveTextContent("Overdue since 17:00 today");

    expect(screen.getByRole("link", { name: "Overdue" })).toHaveAttribute("href", "/overdue");
  });

  it("TEST-140 (c): shows Loading… until the list arrives", async () => {
    const slow = deferred<{ status: number; body?: unknown }>();
    open(custodian, "/overdue", { [OVERDUE]: [slow.promise] });

    await screen.findByRole("heading", { name: "Overdue" });
    expect(screen.getByText("Loading…")).toBeInTheDocument();
    await act(async () => slow.resolve({ status: 200, body: { items: [r21] } }));
    expect(await screen.findByRole("link", { name: "#21" })).toBeInTheDocument();
    expect(screen.queryByText("Loading…")).not.toBeInTheDocument();
  });

  it("TEST-140 (c): no overdue request shows the empty message", async () => {
    open(custodian, "/overdue", { [OVERDUE]: [{ status: 200, body: { items: [] } }] });
    expect(await screen.findByText("No request is overdue.")).toBeInTheDocument();
  });

  it("TEST-140 (c): an error shows the API message, and Try again calls the API again", async () => {
    open(custodian, "/overdue", {
      [OVERDUE]: [{ status: 500, body: errorBody("INTERNAL_ERROR", "Something went wrong.") }, { status: 200, body: { items: [r21] } }],
    });

    expect(await screen.findByText("Something went wrong.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("link", { name: "#21" })).toBeInTheDocument();
    expect(overdueCalls()).toBe(2);
  });

  it("TEST-140 (d): a Borrower sees the Forbidden page at /overdue and has no Overdue link", async () => {
    open(borrower, "/overdue", { [OVERDUE]: [{ status: 200, body: { items: [r21] } }] });

    expect(await screen.findByText("You do not have permission to do this.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Overdue" })).not.toBeInTheDocument();
    expect(overdueCalls()).toBe(0);
  });
});
