import { expect, test, type Page } from "@playwright/test";

// Exists only in the throwaway sample data of this test run.
const OWNER = { name: "Test Owner", email: "owner@example.com", password: "only-for-this-test" };

/** The account can be made once, and two test runs share one server, so the second one signs in. */
async function enter(page: Page) {
  const made = await page.request.post("/api/admin/setup", { data: { ...OWNER, code: "" } });
  if (made.ok()) return;
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.getByLabel("Email").fill(OWNER.email);
  await page.getByLabel("Password").fill(OWNER.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/orders/);
}

test("a visitor cannot see the admin side", async ({ page }) => {
  for (const path of ["/admin", "/admin/orders", "/admin/orders/1", "/admin/messages", "/admin/shop", "/admin/account"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin\/(login|setup)$/);
  }
  expect((await page.request.post("/api/admin/stage", { data: { id: 1, stage: "sent" } })).status()).toBe(401);
});

test("a guest orders, and the admin sees it, prints it and sends it", async ({ page, browser }, info) => {
  const name = `Guest ${info.project.name} ${Date.now()}`;
  // The guest: no account anywhere.
  await page.goto("/");
  await page.getByLabel("Upload a picture for the shirt").filter({ visible: true }).first().setInputFiles("public/media/desk.jpg");
  await expect(page.locator(".st-stage .st-item img")).toBeVisible();
  await page.getByRole("button", { name: "Check my shirt" }).click();
  await page.getByRole("button", { name: "Add to cart" }).click();
  await page.getByRole("button", { name: "Go to checkout" }).click();
  for (const [label, value] of Object.entries({ Email: "guest@example.com", "Full name": name, "Street and apartment": "123 Example St", City: "Redmond", State: "WA", "ZIP code": "98052" }))
    await page.getByLabel(label, { exact: true }).fill(value);
  await page.getByRole("button", { name: "Place order" }).click();
  await expect(page).toHaveURL(/\/order\//);
  const customerPage = page.url();

  // The admin: another browser.
  const context = await browser.newContext({ viewport: page.viewportSize() });
  const admin = await context.newPage();
  await enter(admin);
  await admin.goto("/admin/orders");
  await admin.getByLabel("Search by order number, name or email").fill(name);
  await admin.getByRole("button", { name: "Search" }).click();
  await admin.getByRole("link", { name: new RegExp(name) }).click();
  await expect(admin.getByRole("heading", { level: 1 })).toHaveText(/^TC-\d+$/);
  await expect(admin.getByText(/Picture, 1280 × 720 pixels/)).toBeVisible();
  await expect(admin.getByText(/20\.0 × 11\.3 cm/)).toBeVisible();
  await expect(admin.locator("article .st-item img").first()).toBeVisible();
  const download = admin.waitForEvent("download");
  await admin.getByRole("link", { name: "Download the picture at full size" }).click();
  expect((await download).suggestedFilename()).toMatch(/^picture-.*\.jpeg$/);
  expect(await admin.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

  await admin.getByRole("button", { name: "Sent", exact: true }).click();
  await expect(admin.getByRole("button", { name: "Sent", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect.poll(async () => (await page.request.get(customerPage)).text()).toContain("It is on its way.");
  await context.close();
});

test("the admin answers messages and changes a price", async ({ page }, info) => {
  const text = `Question from ${info.project.name} ${Date.now()}`;
  await page.request.post("/api/contact", { data: { topic: "size", who: "Your Name", mail: "name@example.com", text, shirt: null } });
  await enter(page);
  await page.goto("/admin/messages");
  const card = page.getByRole("listitem").filter({ hasText: text });
  await card.getByRole("button", { name: "Mark as answered" }).click();
  await expect(card.getByRole("button", { name: "Mark as not answered" })).toBeVisible();

  await page.goto("/admin/shop");
  await page.getByLabel("Price of the Football Tee").fill("thirty");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.locator("p[role=alert]")).toContainText("Please check the marked fields");
  await page.getByLabel("Price of the Football Tee").fill("35.50");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved. The shop shows the new figures now.")).toBeVisible();
  await page.goto("/shop/football-tee");
  await expect(page.getByText("$35.50").filter({ visible: true }).first()).toBeVisible();

  await page.goto("/admin/orders");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.goto("/admin/orders");
  await expect(page).toHaveURL(/\/admin\/login$/);
});
