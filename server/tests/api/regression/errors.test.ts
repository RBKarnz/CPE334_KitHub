// TEST-169 (AC-169): every error status the API produces has the SR03-D5 shape (contract SR-03 3.5,
// SDS 6.5, NFR-08): exactly { error: { code, message, details?, requestId } }, requestId equal to the
// X-Request-Id header, and no stack, Prisma, SQL or file path. Regression over existing behaviour.
import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { createTestApp, prisma } from "../../helpers/app.js";
import { signIn } from "../../helpers/auth.js";
import { createCheckoutWorld } from "../../helpers/checkout.js";
import { resetDb } from "../../helpers/db.js";
import { createRequest, createUnit } from "../../helpers/factories.js";

// A route that fails the way a database or programming error would, with internals in its message.
const app = createTestApp(prisma, {
  mountTestRoutes: (api) =>
    api.get("/__regression/throw", () => {
      throw new Error("prisma: SELECT * FROM users failed at C:\\app\\src\\x.ts:12 stack");
    }),
});

let borrower = "";
let custodian = "";
let requestId = 0;
let arduinoId = 0;

beforeAll(async () => {
  await resetDb(prisma);
  const w = await createCheckoutWorld(prisma);
  await createUnit(prisma, { itemTypeId: w.arduino.id });
  // An open request of B1 for Arduino, so a second one breaks BR-04 (409).
  const open = await createRequest(prisma, { borrowerId: w.b1.id, itemTypeId: w.arduino.id, quantity: 1, loanDays: 1 });
  requestId = open.id;
  arduinoId = w.arduino.id;
  borrower = await signIn(app, "borrower1");
  custodian = await signIn(app, "custodian1");
});

function expectSr03Shape(res: request.Response, status: number, code: string) {
  expect(res.status).toBe(status);
  expect(res.headers["content-type"]).toMatch(/^application\/json/);
  expect(Object.keys(res.body)).toEqual(["error"]);
  const keys = Object.keys(res.body.error).sort();
  expect([["code", "message", "requestId"], ["code", "details", "message", "requestId"]]).toContainEqual(keys);
  expect(res.body.error.code).toBe(code);
  expect(typeof res.body.error.message).toBe("string");
  expect(res.body.error.message.length).toBeGreaterThan(0);
  expect(res.body.error.requestId).toBe(res.headers["x-request-id"]);
  if (res.body.error.details !== undefined) {
    expect(Array.isArray(res.body.error.details)).toBe(true);
    for (const d of res.body.error.details) expect(Object.keys(d).sort()).toEqual(["field", "issue"]);
  }
  const text = JSON.stringify(res.body);
  expect(text).not.toMatch(/stack/i);
  expect(text).not.toMatch(/prisma/i);
  expect(text).not.toMatch(/\bSELECT\b/i);
  expect(text).not.toMatch(/[A-Za-z]:\\\\|\/(src|dist|node_modules)\/|\.(ts|js):\d+/);
}

const json = (req: request.Test, cookie: string | undefined, body: string | object) =>
  (cookie ? req.set("Cookie", cookie) : req).set("Content-Type", "application/json").send(body);

describe("TEST-169 (AC-169): one call per error status, each in the SR03-D5 shape", () => {
  it("TEST-169: 400 malformed JSON body", async () => {
    const res = await json(request(app).post("/api/requests"), borrower, '{"lines": [ ,');
    expectSr03Shape(res, 400, "VALIDATION_FAILED");
  });

  it("TEST-169: 400 schema failure, with details", async () => {
    const res = await json(request(app).post("/api/requests"), borrower, { lines: [], loanDays: 0 });
    expectSr03Shape(res, 400, "VALIDATION_FAILED");
    expect(res.body.error.details.length).toBeGreaterThan(0);
  });

  it("TEST-169: 401 without a cookie", async () => {
    expectSr03Shape(await request(app).get("/api/requests"), 401, "UNAUTHENTICATED");
  });

  it("TEST-169: 403 wrong role", async () => {
    expectSr03Shape(await request(app).get("/api/reports/inventory").set("Cookie", borrower), 403, "FORBIDDEN");
  });

  it("TEST-169: 404 missing record", async () => {
    expectSr03Shape(await request(app).get("/api/requests/999999").set("Cookie", custodian), 404, "NOT_FOUND");
  });

  it("TEST-169: 409 a business rule (BR-04)", async () => {
    const res = await json(request(app).post("/api/requests"), borrower, { lines: [{ itemTypeId: arduinoId, quantity: 1 }], loanDays: 1 });
    expectSr03Shape(res, 409, "DUPLICATE_OPEN_REQUEST");
    expect(res.body.error.message).toContain(`Request #${requestId}`);
  });

  it("TEST-169: 415 a text body", async () => {
    const res = await request(app).post("/api/requests").set("Cookie", borrower).set("Content-Type", "text/plain").send("hello");
    expectSr03Shape(res, 415, "UNSUPPORTED_MEDIA_TYPE");
  });

  it("TEST-169: 500 an unexpected error, with none of its internals", async () => {
    const res = await request(app).get("/api/__regression/throw");
    expectSr03Shape(res, 500, "INTERNAL_ERROR");
  });

  it("TEST-169: 404 an unknown /api path", async () => {
    expectSr03Shape(await request(app).get("/api/nope"), 404, "NOT_FOUND");
  });
});
