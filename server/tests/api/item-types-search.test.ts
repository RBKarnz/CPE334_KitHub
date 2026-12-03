// TEST-142 to TEST-147 (AC-142 to AC-147): GET /api/item-types with search, categoryId and
// available (contract F-12 3.3 to 3.6, 5.1; F12-D1 to F12-D4, F12-D7). Before F-12 the route does
// not exist, so the RED run fails on 404 and assertions, not on an import.
import type request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { createTestApp, prisma } from "../helpers/app.js";
import { signIn } from "../helpers/auth.js";
import { resetDb } from "../helpers/db.js";
import { createBorrower, createCategory, createCustodian, createItemType, createItemTypeWithUnits } from "../helpers/factories.js";
import { getAs } from "../helpers/requests.js";

const app = createTestApp();

beforeEach(async () => {
  await resetDb(prisma);
});

/** The data of contract F-12 8.1, with the unit states of TEST-144. */
async function world() {
  await createBorrower(prisma, { username: "borrower1", displayName: "Borrower One" });
  await createCustodian(prisma, { username: "custodian1", displayName: "Custodian One" });
  const boards = await createCategory(prisma, { name: "Microcontroller boards" });
  const sensors = await createCategory(prisma, { name: "Sensors and modules" });
  const kits = await createCategory(prisma, { name: "Component kits" });
  const arduino = await createItemTypeWithUnits(prisma, { categoryId: boards.id, name: "Arduino Uno R3" }, { AVAILABLE: 2, ON_LOAN: 1 });
  const esp32 = await createItemTypeWithUnits(prisma, { categoryId: boards.id, name: "ESP32 DevKitC" }, { ON_LOAN: 1, MAINTENANCE: 1, RETIRED: 1 });
  const sr04 = await createItemTypeWithUnits(prisma, { categoryId: sensors.id, name: "HC-SR04 ultrasonic sensor" }, { AVAILABLE: 1 });
  const kit = await createItemTypeWithUnits(prisma, { categoryId: kits.id, name: "Transistor kit (2N2222 ×4)", isKit: true }, { AVAILABLE: 1 });
  const cable = await createItemType(prisma, { categoryId: kits.id, name: "Cable 50% off" });
  const pin = await createItemType(prisma, { categoryId: kits.id, name: "Pin_header" });
  return { boards, sensors, kits, arduino, esp32, sr04, kit, cable, pin };
}

const names = (res: request.Response) => (res.body.items as { name: string }[]).map((i) => i.name);

/** Query fields are named "x" or "query.x", as in TEST-99 (c) and TEST-133. */
const namesField = (res: request.Response, field: string) =>
  (res.body.error?.details ?? []).some((d: { field: string }) => d.field === field || d.field === `query.${field}`);

describe("TEST-142 (AC-142): search by name", () => {
  it("TEST-142 (a) to (e): case-insensitive substring, trimmed; % and _ match literally", async () => {
    await world();
    const b1 = await signIn(app, "borrower1");
    const search = (q: string) => getAs(app, b1, `/api/item-types?search=${q}`);

    const a = await search("arduino");
    expect(a.status).toBe(200);
    expect(names(a)).toEqual(["Arduino Uno R3"]);
    expect(names(await search("%20SR04%20"))).toEqual(["HC-SR04 ultrasonic sensor"]);
    expect(names(await search("50%25"))).toEqual(["Cable 50% off"]);
    expect(names(await search("_"))).toEqual(["Pin_header"]);
    const none = await search("xyz");
    expect(none.status).toBe(200);
    expect(none.body.items).toEqual([]);
  });
});

describe("TEST-143 (AC-143): filter by category", () => {
  it("TEST-143 (a), (b): only that category's item types; an unknown category is 404", async () => {
    const w = await world();
    const b1 = await signIn(app, "borrower1");
    const a = await getAs(app, b1, `/api/item-types?categoryId=${w.boards.id}`);
    expect(a.status).toBe(200);
    expect(names(a)).toEqual(["Arduino Uno R3", "ESP32 DevKitC"]);

    const b = await getAs(app, b1, "/api/item-types?categoryId=999999");
    expect(b.status).toBe(404);
    expect(b.body.error.code).toBe("NOT_FOUND");
    expect(b.body.error.message).toBe("Category 999999 does not exist.");
  });
});

describe("TEST-144 (AC-144): available only, with the catalog's count", () => {
  it("TEST-144 (a), (b): Arduino with 2, not ESP32; the same counts as GET /api/categories", async () => {
    const w = await world();
    const b1 = await signIn(app, "borrower1");
    const a = await getAs(app, b1, "/api/item-types?available=true");
    expect(a.status).toBe(200);
    const items = a.body.items as { id: number; availableCount: number }[];
    expect(items.find((i) => i.id === w.arduino.id)?.availableCount).toBe(2);
    expect(items.some((i) => i.id === w.esp32.id)).toBe(false);
    expect(items.every((i) => i.availableCount >= 1)).toBe(true);

    const all = await getAs(app, b1, "/api/item-types");
    const categories = await getAs(app, b1, "/api/categories");
    const fromCatalog = new Map(
      (categories.body.items as { itemTypes: { id: number; availableCount: number }[] }[])
        .flatMap((c) => c.itemTypes)
        .map((t) => [t.id, t.availableCount]),
    );
    expect(all.status).toBe(200);
    for (const item of all.body.items as { id: number; availableCount: number }[])
      expect(item.availableCount, `item type ${item.id}`).toBe(fromCatalog.get(item.id));
  });
});

describe("TEST-145 (AC-145): filters combine with AND; order", () => {
  it("TEST-145 (a) to (c): every combination, no filter in F12-D4 order, and an empty match", async () => {
    const w = await world();
    await createItemTypeWithUnits(prisma, { categoryId: w.boards.id, name: "Arduino Mega" }, { ON_LOAN: 1 });
    await createItemTypeWithUnits(prisma, { categoryId: w.boards.id, name: "Raspberry Pi Pico" }, { AVAILABLE: 1 });
    await createItemTypeWithUnits(prisma, { categoryId: w.sensors.id, name: "Arduino sensor shield" }, { AVAILABLE: 1 });
    const b1 = await signIn(app, "borrower1");
    const get = async (q: string) => {
      const res = await getAs(app, b1, `/api/item-types${q}`);
      expect(res.status, q).toBe(200);
      return names(res);
    };
    const boards = w.boards.id;

    expect(await get(`?search=arduino&categoryId=${boards}&available=true`)).toEqual(["Arduino Uno R3"]);
    expect(await get(`?categoryId=${boards}&available=true`)).toEqual(["Arduino Uno R3", "Raspberry Pi Pico"]);
    expect(await get("?search=arduino&available=true")).toEqual(["Arduino Uno R3", "Arduino sensor shield"]);
    expect(await get(`?search=arduino&categoryId=${boards}`)).toEqual(["Arduino Mega", "Arduino Uno R3"]);
    // Category name, then item type name, then id: Component kits, Microcontroller boards, Sensors and modules.
    expect(await get("")).toEqual([
      "Cable 50% off",
      "Pin_header",
      "Transistor kit (2N2222 ×4)",
      "Arduino Mega",
      "Arduino Uno R3",
      "ESP32 DevKitC",
      "Raspberry Pi Pico",
      "Arduino sensor shield",
      "HC-SR04 ultrasonic sensor",
    ]);
    const empty = await getAs(app, b1, `/api/item-types?search=kit&categoryId=${w.sensors.id}`);
    expect(empty.status).toBe(200);
    expect(empty.body).toEqual({ items: [] });
  });
});

describe("TEST-146 (AC-146): validation, sign-in and both roles", () => {
  it.each([
    ["(a) a blank search", "search=%20%20", "search"],
    ["(b) a search of 101 characters", `search=${"a".repeat(101)}`, "search"],
    ["(c) a non-numeric categoryId", "categoryId=abc", "categoryId"],
    ["(d) categoryId 0", "categoryId=0", "categoryId"],
    ["(e) available=false", "available=false", "available"],
    ["(f) an unknown field", "sort=name", "sort"],
  ])("TEST-146 %s is 400 naming the field", async (_case, query, field) => {
    await world();
    const res = await getAs(app, await signIn(app, "borrower1"), `/api/item-types?${query}`);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_FAILED");
    expect(namesField(res, field), JSON.stringify(res.body.error.details)).toBe(true);
  });

  it("TEST-146 (g), (h): no session is 401; a Borrower and a Custodian get the same body", async () => {
    const w = await world();
    const noSession = await getAs(app, undefined, "/api/item-types");
    expect(noSession.status).toBe(401);
    expect(noSession.body.error.code).toBe("UNAUTHENTICATED");

    const q = `/api/item-types?search=a&categoryId=${w.boards.id}`;
    const asBorrower = await getAs(app, await signIn(app, "borrower1"), q);
    const asCustodian = await getAs(app, await signIn(app, "custodian1"), q);
    expect(asBorrower.status).toBe(200);
    expect(asCustodian.body).toEqual(asBorrower.body);
  });

  it("TEST-146: a search of exactly 100 characters is accepted", async () => {
    await world();
    const res = await getAs(app, await signIn(app, "borrower1"), `/api/item-types?search=${"a".repeat(100)}`);
    expect(res.status).toBe(200);
  });
});

describe("TEST-147 (AC-147): each item has exactly the F04-D6 fields", () => {
  it("TEST-147: no unit IDs or asset tags", async () => {
    await world();
    const res = await getAs(app, await signIn(app, "borrower1"), "/api/item-types");
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThan(0);
    for (const item of res.body.items) {
      expect(Object.keys(item).sort()).toEqual(
        ["availableCount", "category", "description", "id", "isKit", "maxLoanDays", "maxQuantityPerRequest", "name"].sort(),
      );
      expect(Object.keys(item.category).sort()).toEqual(["id", "name"]);
    }
  });
});
