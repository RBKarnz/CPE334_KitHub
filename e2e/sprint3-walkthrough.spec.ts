// TEST-170 (AC-170, SR-03 3.6): the Sprint 3 pages in a real browser on the built app and
// kithub_test. A Borrower searches the catalog and sends a request; a Custodian approves it and
// sees "Pick up by …", checks it out, opens Overdue (a prepared overdue request is listed), the
// inventory report and the unit history; the Borrower opens History and sees the steps. Data comes
// from the factories on empty tables (e2e/support), never from the demo seed. The narrow-screen
// part is the second test of narrow-screens.spec.ts.
import type { Page } from "@playwright/test";
import { createBorrower, createCustodian, createOverdueRequest } from "./support/db.js";
import { evidence, expect, signIn, signOut, test } from "./support/fixtures.js";
import { createStockedItemType } from "./support/world.js";

const nav = (page: Page) => page.getByRole("navigation", { name: "Main" });
const notice = (page: Page, text: string) => page.getByRole("status").filter({ hasText: text });

async function signInAs(page: Page, username: string) {
  await signIn(page, username);
  await expect(nav(page).getByRole("button", { name: "Sign out" })).toBeVisible();
}

test("TEST-170: Sprint 3 walkthrough: search, reserve, check out, overdue, report, histories", async ({ page, db }, testInfo) => {
  test.setTimeout(180_000);
  await createBorrower(db, { username: "borrower1", displayName: "Borrower One" });
  const late = await createBorrower(db, { username: "borrower2", displayName: "Borrower Two" });
  const custodian = await createCustodian(db, { username: "custodian1", displayName: "Custodian One" });
  await createStockedItemType(db, { category: "Microcontroller boards", name: "Arduino Uno R3", prefix: "KH-ARD", units: 5 });
  const esp32 = await createStockedItemType(db, { category: "Wireless boards", name: "ESP32 DevKitC", prefix: "KH-ESP", units: 2 });
  const dmm = await createStockedItemType(db, { category: "Instruments", name: "Digital multimeter", prefix: "KH-DMM", units: 1, maxLoanDays: 3 });
  // Borrower Two holds a Digital multimeter due three days ago: listed on Overdue (F-11).
  const overdue = await createOverdueRequest(db, {
    borrowerId: late.id,
    custodianId: custodian.id,
    itemTypeId: dmm.itemType.id,
    assetTag: "KH-DMM-0002",
    dueAt: new Date(Date.now() - 3 * 86_400_000),
  });

  let requestId = 0;
  await test.step("Borrower: search the catalog and send a request (F-12, F-04)", async () => {
    await signInAs(page, "borrower1");
    await page.getByLabel("Search item types").fill("esp");
    await expect(page).toHaveURL(/[?&]q=esp\b/);
    await expect(page.getByText("ESP32 DevKitC")).toBeVisible();
    await expect(page.getByText("Arduino Uno R3")).toHaveCount(0);
    await evidence(page, testInfo, "TEST-170 1 catalog search");
    await page.getByRole("button", { name: "Request ESP32 DevKitC" }).click();
    await page.getByRole("button", { name: "Submit request" }).click();
    const submitted = notice(page, "submitted");
    await expect(submitted).toHaveText(/^Request #\d+ submitted\.$/);
    requestId = Number((await submitted.textContent())!.match(/#(\d+)/)![1]);
    await signOut(page);
  });

  const unitTag = esp32.units[0].assetTag;
  await test.step("Custodian: approve, see Pick up by, check out (F-10, F-07)", async () => {
    await signInAs(page, "custodian1");
    await page.goto(`/requests/${requestId}`);
    await page.getByRole("button", { name: "Approve", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: `Approve Request #${requestId}` }).click();
    await expect(notice(page, "approved")).toHaveText(`Request #${requestId} approved.`);
    await expect(page.getByText(/^Pick up by \d{1,2} \w{3} \d{4}, \d{2}:\d{2}$/)).toBeVisible();
    await evidence(page, testInfo, "TEST-170 2 approved, pick up by");

    await nav(page).getByRole("link", { name: "Ready for checkout" }).click();
    await page.getByRole("button", { name: `Check out Request #${requestId}` }).click();
    const dialog = page.getByRole("dialog", { name: `Check out Request #${requestId}` });
    await dialog.getByLabel(unitTag, { exact: true }).check();
    await dialog.getByRole("button", { name: `Check out 1 unit for Request #${requestId}` }).click();
    await expect(dialog).toBeHidden();
    await expect(notice(page, "checked out")).toHaveText(new RegExp(`^Request #${requestId} checked out: ${unitTag}, due .+$`));
  });

  await test.step("Custodian: Overdue lists the prepared request only (F-11)", async () => {
    await nav(page).getByRole("link", { name: "Overdue" }).click();
    await expect(page.getByRole("heading", { name: "Overdue", level: 1 })).toBeVisible();
    const row = page.getByRole("row").filter({ has: page.getByRole("link", { name: `#${overdue.request.id}`, exact: true }) });
    await expect(row).toContainText("Borrower Two (borrower2)");
    await expect(row).toContainText("KH-DMM-0002");
    await expect(row).toContainText(/\d+ days? overdue/);
    await expect(page.getByRole("link", { name: `#${requestId}`, exact: true })).toHaveCount(0);
    await evidence(page, testInfo, "TEST-170 3 overdue");
  });

  await test.step("Custodian: inventory report (F-14)", async () => {
    await nav(page).getByRole("link", { name: "Reports" }).click();
    await expect(page.getByRole("heading", { name: "Inventory report", level: 1 })).toBeVisible();
    const espRow = page.getByRole("row").filter({ hasText: "ESP32 DevKitC" });
    // Category, item type, then Available (unit state), On loan, Maintenance, Retired, Total units,
    // Active loans, Overdue requests.
    await expect(espRow.locator("th, td")).toHaveText(["Wireless boards", "ESP32 DevKitC", "1", "1", "0", "0", "2", "1", "0"]);
    const dmmRow = page.getByRole("row").filter({ hasText: "Digital multimeter" });
    await expect(dmmRow.locator("th, td").last()).toHaveText("1");
    await evidence(page, testInfo, "TEST-170 4 inventory report");
  });

  await test.step("Custodian: unit history from the request detail (F-13)", async () => {
    await page.goto(`/requests/${requestId}`);
    await page.getByRole("link", { name: unitTag, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/units/${esp32.units[0].id}/history$`));
    await expect(page.getByRole("heading", { level: 1 })).toContainText(unitTag);
    const loanRow = page.getByRole("row").filter({ has: page.getByRole("link", { name: `Request #${requestId}`, exact: true }) });
    await expect(loanRow).toContainText("Borrower One (borrower1)");
    await expect(page.getByRole("cell", { name: "Available → On loan", exact: true })).toBeVisible();
    await expect(page.getByRole("cell", { name: `${unitTag} (ESP32 DevKitC) lent`, exact: true })).toBeVisible();
    await evidence(page, testInfo, "TEST-170 5 unit history");
    await signOut(page);
  });

  await test.step("Borrower: History shows the steps (F-13)", async () => {
    await signInAs(page, "borrower1");
    await nav(page).getByRole("link", { name: "History" }).click();
    await expect(page.getByRole("heading", { name: "My history", level: 1 })).toBeVisible();
    for (const event of ["Request created", "Approved", "Checked out", `${unitTag} (ESP32 DevKitC) lent`]) {
      await expect(page.getByRole("cell", { name: event, exact: true })).toBeVisible();
    }
    await expect(page.getByRole("cell", { name: "You", exact: true })).toBeVisible();
    await expect(page.getByRole("cell", { name: "A Custodian", exact: true }).first()).toBeVisible();
    await expect(page.getByText("Custodian One")).toHaveCount(0);
    await evidence(page, testInfo, "TEST-170 6 borrower history");
  });

  // The new request has exactly one loan (the prepared overdue request was written directly).
  expect(await db.loan.count({ where: { requestLine: { requestId } } })).toBe(1);
});
