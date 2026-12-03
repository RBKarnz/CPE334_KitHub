// TEST-148 and TEST-149 (AC-148, AC-149): the Catalog filter bar (contract F-12 3.1, 4.2; F12-D6,
// F12-D8). The app is rendered with fetch stubbed, so this file imports no module F-12 adds and its
// RED run fails on missing controls, not on an import.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "../src/App";
import { deferred } from "./render";
import { errorBody, stubFetch, type FetchStub } from "./fetch-stub";

const borrower = { id: 3, username: "borrower1", displayName: "Borrower One", role: "BORROWER" };

const item = (id: number, name: string, availableCount: number, category: { id: number; name: string }) => ({
  id,
  name,
  description: "",
  isKit: false,
  maxLoanDays: 14,
  maxQuantityPerRequest: 2,
  availableCount,
  category,
});
const boards = { id: 2, name: "Microcontroller boards" };
const sensors = { id: 5, name: "Sensors and modules" };
const arduino = item(3, "Arduino Uno R3", 2, boards);
const esp32 = item(4, "ESP32 DevKitC", 0, boards);
const sr04 = item(7, "HC-SR04 ultrasonic sensor", 1, sensors);

const withoutCategory = ({ category: _c, ...rest }: ReturnType<typeof item>) => rest;
const categories = {
  items: [
    { id: 2, name: "Microcontroller boards", description: null, defaultMaxLoanDays: 14, defaultMaxQuantity: 2, itemTypes: [arduino, esp32].map(withoutCategory) },
    { id: 5, name: "Sensors and modules", description: null, defaultMaxLoanDays: 14, defaultMaxQuantity: 2, itemTypes: [sr04].map(withoutCategory) },
  ],
};

let stub: FetchStub;
let location = "";
function LocationProbe() {
  const l = useLocation();
  location = `${l.pathname}${l.search}`;
  return null;
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderCatalog(at: string, routes: FetchStub["routes"] = {}) {
  stub = stubFetch();
  stub.routes = {
    "GET /api/auth/me": [{ status: 200, body: { user: borrower } }],
    "GET /api/categories": [{ status: 200, body: categories }],
    ...routes,
  };
  return render(
    <MemoryRouter initialEntries={[at]}>
      <App />
      <LocationProbe />
    </MemoryRouter>,
  );
}

const itemTypeCalls = () => stub.calls.filter((c) => c.startsWith("GET /api/item-types?") || c === "GET /api/item-types");
const searchBox = () => screen.getByLabelText("Search item types");
const categorySelect = () => screen.getByLabelText("Category");
const availableOnly = () => screen.getByLabelText("Available only");

describe("TEST-148 (AC-148): search, category and available only", () => {
  it("TEST-148 (a) to (c): each control narrows the list, calls the API once and goes into the URL", async () => {
    renderCatalog("/catalog", {
      "GET /api/item-types?search=ard": [{ status: 200, body: { items: [arduino] } }],
      "GET /api/item-types?search=ard&categoryId=2": [{ status: 200, body: { items: [arduino] } }],
      "GET /api/item-types?search=ard&categoryId=2&available=true": [{ status: 200, body: { items: [arduino] } }],
    });
    await screen.findByRole("heading", { name: "Microcontroller boards" });

    // (a) typing waits 300 ms, then one call.
    fireEvent.change(await screen.findByLabelText("Search item types"), { target: { value: "ard" } });
    await waitFor(() => expect(itemTypeCalls()).toEqual(["GET /api/item-types?search=ard"]));
    await waitFor(() => expect(screen.queryByText("ESP32 DevKitC")).not.toBeInTheDocument());
    expect(screen.getByRole("link", { name: "Arduino Uno R3" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Sensors and modules" })).not.toBeInTheDocument();
    expect(location).toBe("/catalog?q=ard");

    // (b) a category.
    fireEvent.change(categorySelect(), { target: { value: "2" } });
    await waitFor(() => expect(itemTypeCalls().at(-1)).toBe("GET /api/item-types?search=ard&categoryId=2"));
    expect(location).toBe("/catalog?q=ard&category=2");

    // (c) available only.
    fireEvent.click(availableOnly());
    await waitFor(() => expect(itemTypeCalls().at(-1)).toBe("GET /api/item-types?search=ard&categoryId=2&available=true"));
    expect(location).toBe("/catalog?q=ard&category=2&available=1");
    expect(screen.getByRole("heading", { name: "Microcontroller boards" })).toBeInTheDocument();
  });

  it("TEST-148 (d): filters in the URL prefill the controls and give one call with both", async () => {
    renderCatalog("/catalog?q=ard&available=1", {
      "GET /api/item-types?search=ard&available=true": [{ status: 200, body: { items: [arduino] } }],
    });
    expect(await screen.findByRole("link", { name: "Arduino Uno R3" })).toBeInTheDocument();
    expect(searchBox()).toHaveValue("ard");
    expect(availableOnly()).toBeChecked();
    expect(categorySelect()).toHaveValue("");
    expect(itemTypeCalls()).toEqual(["GET /api/item-types?search=ard&available=true"]);
  });

  it("TEST-148 (e): a Borrower can request a filtered item type", async () => {
    renderCatalog("/catalog?q=ard", {
      "GET /api/item-types?search=ard": [{ status: 200, body: { items: [arduino] } }],
    });
    fireEvent.click(await screen.findByRole("button", { name: "Request Arduino Uno R3" }));
    await waitFor(() => expect(location).toBe("/requests/new?itemTypeId=3"));
  });

  it("TEST-148 (f): a category or Available only chosen within 300 ms of typing is kept when the search timer fires", async () => {
    renderCatalog("/catalog", {
      "GET /api/item-types?search=ard": [{ status: 200, body: { items: [arduino] } }],
      "GET /api/item-types?search=ard&categoryId=2": [{ status: 200, body: { items: [arduino] } }],
      "GET /api/item-types?search=ardu&categoryId=2": [{ status: 200, body: { items: [arduino] } }],
      "GET /api/item-types?search=ardu&categoryId=2&available=true": [{ status: 200, body: { items: [arduino] } }],
    });
    await screen.findByRole("heading", { name: "Microcontroller boards" });
    const pastTheTimer = () => new Promise((resolve) => setTimeout(resolve, 400));

    // Type, then pick a category before the 300 ms timer of the typing has fired.
    fireEvent.change(searchBox(), { target: { value: "ard" } });
    fireEvent.change(categorySelect(), { target: { value: "2" } });
    expect(location).toBe("/catalog?q=ard&category=2");
    await pastTheTimer();
    expect(location).toBe("/catalog?q=ard&category=2");
    expect(categorySelect()).toHaveValue("2");

    // The same for Available only.
    fireEvent.change(searchBox(), { target: { value: "ardu" } });
    fireEvent.click(availableOnly());
    expect(location).toBe("/catalog?q=ardu&category=2&available=1");
    await pastTheTimer();
    expect(location).toBe("/catalog?q=ardu&category=2&available=1");
    expect(availableOnly()).toBeChecked();
    expect(categorySelect()).toHaveValue("2");
    await waitFor(() => expect(itemTypeCalls().at(-1)).toBe("GET /api/item-types?search=ardu&categoryId=2&available=true"));
  });
});

describe("TEST-149 (AC-149): states, Clear filters and invalid URL values", () => {
  it("TEST-149 (a): Loading… while the filtered list is on its way", async () => {
    const slow = deferred<{ status: number; body?: unknown }>();
    renderCatalog("/catalog?q=ard", { "GET /api/item-types?search=ard": [slow.promise] });
    // The page first, so the sign-in check's own "Loading…" is not the one found.
    await screen.findByRole("heading", { level: 1, name: "Catalog" });
    expect(screen.getByText("Loading…")).toBeInTheDocument();
    slow.resolve({ status: 200, body: { items: [arduino] } });
    expect(await screen.findByRole("link", { name: "Arduino Uno R3" })).toBeInTheDocument();
  });

  it("TEST-149 (b): an error shows the message, and Try again calls again", async () => {
    renderCatalog("/catalog?q=ard", {
      "GET /api/item-types?search=ard": [
        { status: 500, body: errorBody("INTERNAL_ERROR", "Something went wrong.") },
        { status: 200, body: { items: [arduino] } },
      ],
    });
    expect(await screen.findByText("Something went wrong.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("link", { name: "Arduino Uno R3" })).toBeInTheDocument();
    expect(itemTypeCalls()).toHaveLength(2);
  });

  it("TEST-149 (c): no match shows the message; Clear filters resets the controls, the URL and the list", async () => {
    renderCatalog("/catalog?q=zzz&category=5&available=1", {
      "GET /api/item-types?search=zzz&categoryId=5&available=true": [{ status: 200, body: { items: [] } }],
    });
    expect(await screen.findByText("No item types match these filters.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));

    await waitFor(() => expect(location).toBe("/catalog"));
    expect(searchBox()).toHaveValue("");
    expect(categorySelect()).toHaveValue("");
    expect(availableOnly()).not.toBeChecked();
    expect(await screen.findByRole("link", { name: "ESP32 DevKitC" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Sensors and modules" })).toBeInTheDocument();
  });

  it("TEST-149 (d): invalid values in the URL are ignored: defaults and the unfiltered catalog", async () => {
    renderCatalog("/catalog?category=abc&available=yes");
    expect(await screen.findByRole("link", { name: "ESP32 DevKitC" })).toBeInTheDocument();
    expect(categorySelect()).toHaveValue("");
    expect(availableOnly()).not.toBeChecked();
    expect(searchBox()).toHaveValue("");
    expect(itemTypeCalls()).toEqual([]);
    expect(stub.calls.filter((c) => c === "GET /api/categories")).toHaveLength(1);
  });

  it("TEST-149 (e): an unknown category from the URL shows the API's 404 with Clear filters", async () => {
    renderCatalog("/catalog?category=999", {
      "GET /api/item-types?categoryId=999": [{ status: 404, body: errorBody("NOT_FOUND", "Category 999 does not exist.") }],
    });
    expect(await screen.findByText("Category 999 does not exist.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeInTheDocument();
  });

  it("TEST-149: the three controls have labels", async () => {
    renderCatalog("/catalog");
    await screen.findByRole("heading", { name: "Microcontroller boards" });
    const bar = screen.getByRole("search");
    expect(within(bar).getByLabelText("Search item types")).toHaveAttribute("placeholder", "Name, for example Arduino");
    expect(within(bar).getByLabelText("Category")).toBeInTheDocument();
    expect(within(bar).getByLabelText("Available only")).toBeInTheDocument();
    expect(within(bar).getByRole("option", { name: "All categories" })).toBeInTheDocument();
    expect(within(bar).getByRole("option", { name: "Sensors and modules" })).toBeInTheDocument();
  });
});
