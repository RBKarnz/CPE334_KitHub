// TEST-131 (AC-131): "Pick up by …", "Not picked up by …" with the Expired badge, the System entry
// in the Custodian history, and the F-10 rejections as the dialog's alert (contract F-10 4.2, 4.3).
// The app is rendered with fetch stubbed, so this file imports no page or API module F-10 changes
// and its RED run fails on assertions.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import { errorBody, stubFetch, type FetchStub } from "./fetch-stub";

const borrower = { id: 3, username: "borrower1", displayName: "Borrower One", role: "BORROWER" };
const custodian = { id: 1, username: "custodian1", displayName: "Custodian One", role: "CUSTODIAN" };
const borrowerSummary = { id: 3, username: "borrower1", displayName: "Borrower One" };
const custodianSummary = { id: 1, username: "custodian1", displayName: "Custodian One" };

// Approved Fri 4 Dec 2026, 15:00 ICT: pick up by Tue 8 Dec 2026, 15:00 ICT (contract F-10 5.1).
const approved = {
  id: 12,
  status: "APPROVED",
  createdAt: "2026-12-04T07:00:00.000Z",
  loanDays: 7,
  decidedAt: "2026-12-04T08:00:00.000Z",
  rejectionReason: null,
  dueAt: null,
  overdue: false,
  pickupBy: "2026-12-08T08:00:00.000Z",
  borrower: borrowerSummary,
  lines: [{ id: 5, itemType: { id: 3, name: "Arduino Uno R3" }, quantity: 1, loans: [] }],
};
// Approved Mon 30 Nov 2026, 10:00 ICT and not picked up by Wed 2 Dec 2026, 10:00 ICT.
const expired = {
  ...approved,
  id: 11,
  status: "EXPIRED",
  createdAt: "2026-11-30T02:00:00.000Z",
  decidedAt: "2026-11-30T03:00:00.000Z",
  pickupBy: "2026-12-02T03:00:00.000Z",
};
const expiredForCustodian = {
  ...expired,
  decidedBy: custodianSummary,
  history: [
    {
      id: 40,
      occurredAt: "2026-11-30T02:00:00.000Z",
      actor: borrowerSummary,
      entityType: "REQUEST",
      action: "CREATED",
      fromStatus: null,
      toStatus: "PENDING",
      details: null,
    },
    {
      id: 41,
      occurredAt: "2026-11-30T03:00:00.000Z",
      actor: custodianSummary,
      entityType: "REQUEST",
      action: "STATUS_CHANGED",
      fromStatus: "PENDING",
      toStatus: "APPROVED",
      details: null,
    },
    {
      id: 42,
      occurredAt: "2026-12-02T03:00:00.000Z",
      actor: null,
      entityType: "REQUEST",
      action: "STATUS_CHANGED",
      fromStatus: "APPROVED",
      toStatus: "EXPIRED",
      details: null,
    },
  ],
};
const pending = { ...approved, id: 13, status: "PENDING", decidedAt: null, pickupBy: null, decidedBy: null, history: [] };

const PICK_UP = "Pick up by 8 Dec 2026, 15:00";
const NOT_PICKED_UP = "Not picked up by 2 Dec 2026, 10:00";

let stub: FetchStub;
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderApp(user: typeof borrower, at: string, routes: FetchStub["routes"]) {
  stub = stubFetch();
  stub.routes = { "GET /api/auth/me": [{ status: 200, body: { user } }], ...routes };
  return render(
    <MemoryRouter initialEntries={[at]}>
      <App />
    </MemoryRouter>,
  );
}

describe("TEST-131 (AC-131) (a): Borrower My requests and request detail", () => {
  it("TEST-131 (a): My requests shows Pick up by for APPROVED and Not picked up by with Expired for EXPIRED", async () => {
    renderApp(borrower, "/requests", { "GET /api/requests": [{ status: 200, body: { items: [approved, expired] } }] });
    const approvedRow = (await screen.findByText("Request #12")).closest("a")!;
    expect(within(approvedRow).getByText(PICK_UP)).toBeInTheDocument();
    const expiredRow = screen.getByText("Request #11").closest("a")!;
    expect(within(expiredRow).getByText("Expired")).toBeInTheDocument();
    expect(within(expiredRow).getByText(NOT_PICKED_UP)).toBeInTheDocument();
  });

  it("TEST-131 (a): the detail shows Pick up by for an APPROVED request", async () => {
    renderApp(borrower, "/requests/12", { "GET /api/requests/12": [{ status: 200, body: approved }] });
    expect(await screen.findByText(PICK_UP)).toBeInTheDocument();
  });

  it("TEST-131 (a): the detail shows Expired and Not picked up by for an EXPIRED request", async () => {
    renderApp(borrower, "/requests/11", { "GET /api/requests/11": [{ status: 200, body: expired }] });
    expect(await screen.findByText(NOT_PICKED_UP)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Expired");
  });
});

describe("TEST-131 (AC-131) (b): Custodian All requests and request detail", () => {
  it("TEST-131 (b): All requests shows both lines in the State column", async () => {
    renderApp(custodian, "/requests", { "GET /api/requests": [{ status: 200, body: { items: [expired, approved] } }] });
    const approvedRow = (await screen.findByRole("link", { name: "#12" })).closest("tr")!;
    expect(within(approvedRow).getByText(PICK_UP)).toBeInTheDocument();
    const expiredRow = screen.getByRole("link", { name: "#11" }).closest("tr")!;
    expect(within(expiredRow).getByText("Expired")).toBeInTheDocument();
    expect(within(expiredRow).getByText(NOT_PICKED_UP)).toBeInTheDocument();
  });

  it("TEST-131 (b): the Custodian detail shows Not picked up by and the System history entry", async () => {
    renderApp(custodian, "/requests/11", { "GET /api/requests/11": [{ status: 200, body: expiredForCustodian }] });
    expect(await screen.findByText(NOT_PICKED_UP)).toBeInTheDocument();
    const rows = screen.getAllByRole("row");
    const systemRow = rows.find((row) => within(row).queryByText("System"))!;
    expect(systemRow).toBeDefined();
    expect(systemRow).toHaveTextContent("2 Dec 2026, 10:00");
    expect(systemRow).toHaveTextContent(/Approved → Expired/i);
  });
});

describe("TEST-131 (AC-131) (c), (d): F-10 rejections in the dialogs", () => {
  it("TEST-131 (c): 409 REQUEST_EXPIRED is the checkout dialog's alert; the dialog stays open; closing it reloads", async () => {
    const message = "Request #12 has expired: it was not checked out within 48 hours of approval.";
    renderApp(custodian, "/pending", {
      "GET /api/requests?status=APPROVED": [{ status: 200, body: { items: [approved] } }],
      "GET /api/item-types/3/units?status=AVAILABLE": [
        { status: 200, body: { items: [{ id: 7, assetTag: "KH-ARD-0007", status: "AVAILABLE" }] } },
      ],
      "GET /api/item-types/3/due-date-preview?days=7": [
        { status: 200, body: { itemTypeId: 3, maxLoanDays: 14, at: "2026-12-08T08:00:00.000Z", dueAt: "2026-12-15T10:00:00.000Z" } },
      ],
      "POST /api/requests/12/checkout": [{ status: 409, body: errorBody("REQUEST_EXPIRED", message) }],
    });
    fireEvent.click(await screen.findByRole("button", { name: /Check out Request #12/ }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(await within(dialog).findByLabelText("KH-ARD-0007"));
    fireEvent.click(within(dialog).getByRole("button", { name: "Check out 1 unit for Request #12" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(message);
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    await waitFor(() =>
      expect(stub.calls.filter((c) => c === "GET /api/requests?status=APPROVED").length).toBeGreaterThanOrEqual(2),
    );
  });

  it("TEST-131 (d): 409 ITEM_TYPE_UNAVAILABLE is the approve dialog's alert; the dialog stays open", async () => {
    const message = "Arduino Uno R3 has only 1 available unit; you asked for 2.";
    renderApp(custodian, "/requests/13", {
      "GET /api/requests/13": [{ status: 200, body: pending }],
      "POST /api/requests/13/approve": [
        { status: 409, body: errorBody("ITEM_TYPE_UNAVAILABLE", message, [{ field: "lines[0].itemTypeId", issue: "1 available" }]) },
      ],
    });
    fireEvent.click(await screen.findByRole("button", { name: "Approve" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Approve Request #13" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(message);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
