import { expect, test, type Page } from "@playwright/test";

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 0) < 900;

/** Draws a zigzag on the shirt, the way a hand would. */
async function draw(page: Page) {
  const area = page.getByTestId("draw-area");
  await area.scrollIntoViewIfNeeded();
  const box = await area.boundingBox();
  if (!box) throw new Error("The drawing area is not on the page");
  const x = box.x + box.width * 0.3;
  const y = box.y + box.height * 0.4;
  await page.mouse.move(x, y);
  await page.mouse.down();
  for (let i = 1; i <= 14; i++) await page.mouse.move(x + (box.width * 0.4 * i) / 14, y + (i % 2 ? -box.height * 0.1 : box.height * 0.06));
  await page.mouse.up();
}
async function goTo(page: Page, name: string) {
  if (isPhone(page)) {
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await page.getByRole("navigation", { name: "Menu" }).getByRole("link", { name, exact: true }).click();
  } else await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name, exact: true }).click();
}
async function fillAddress(page: Page) {
  for (const [label, value] of Object.entries({ Email: "name@example.com", "Full name": "Your Name", "Street and apartment": "123 Example St", City: "Redmond", State: "WA", "ZIP code": "98052" }))
    await page.getByLabel(label, { exact: true }).fill(value);
}
/** Fails a test when the page itself reports an error. */
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (error) => {
    throw error;
  });
});

test("draw a shirt, buy it, and see it on the order page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Draw on it, or add a picture" })).toBeVisible();
  await draw(page);
  await expect(page.getByRole("heading", { name: "This one is yours" })).toBeVisible();
  await page.getByRole("button", { name: "Add to cart", exact: true }).first().click();
  const cart = page.getByRole("dialog", { name: "Your cart" });
  await expect(cart).toContainText("your design");
  await cart.getByRole("button", { name: "One more" }).click();
  await expect(cart).toContainText("$53.00");
  await cart.getByRole("button", { name: "Go to checkout" }).click();

  await expect(page).toHaveURL(/\/checkout$/);
  await page.getByRole("button", { name: "Place order" }).click();
  await expect(page.getByLabel("Email", { exact: true })).toBeFocused();
  await fillAddress(page);
  await page.getByRole("button", { name: "Place order" }).click();

  await expect(page).toHaveURL(/\/order\/[a-f0-9]{32}$/);
  await expect(page.getByText("You drew it.")).toBeAttached();
  await expect(page.getByText(/^TC-\d+$/)).toBeVisible();
  await expect(page.getByText("$53.00")).toBeVisible();
  await page.getByRole("link", { name: "Draw another shirt" }).click();
  await expect(page.getByRole("button", { name: "Cart, 0 items" }).filter({ visible: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Draw on it, or add a picture" })).toBeVisible();
});

test("a drawing and the cart survive a reload", async ({ page }) => {
  await page.goto("/");
  await draw(page);
  await page.getByRole("button", { name: "Add to cart", exact: true }).first().click();
  await page.waitForTimeout(600);
  await page.reload();
  await expect(page.getByRole("heading", { name: "This one is yours" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Cart, 1 item" }).filter({ visible: true })).toBeVisible();
});

test("on a white shirt the pencil takes an ink that shows", async ({ page }) => {
  await page.goto("/design");
  await page.getByRole("button", { name: "Shirt", exact: true }).click();
  await page.getByRole("button", { name: "White", exact: true }).first().click();
  await page.waitForTimeout(600);
  await page.goto("/");
  await expect(page.getByRole("group", { name: "Ink" }).getByRole("button", { name: "Dark green", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".hm-crossing")).toBeAttached();
});

test("set words, check the shirt and add it", async ({ page }) => {
  await page.goto("/design");
  await page.getByRole("button", { name: "Words", exact: true }).click();
  await page.getByRole("button", { name: "Add words", exact: true }).click();
  await page.getByRole("textbox", { name: "Your words" }).fill("Ridge Club");
  await page.getByRole("button", { name: "College arch" }).click();
  await page.getByRole("button", { name: "Name and number on the back" }).click();
  await expect(page.getByText("front and back print").filter({ visible: true })).toBeVisible();
  await page.getByRole("button", { name: "Check my shirt" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your shirt is ready to print");
  await expect(page.getByText(/RIDGE CLUB/).first()).toBeAttached();
  await expect(page.getByText("$33.00").filter({ visible: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page.getByRole("dialog", { name: "Your cart" })).toContainText("$28.00");
});

test("move, turn and undo with the mouse and the keyboard", async ({ page }) => {
  await page.goto("/design");
  await page.getByRole("button", { name: "Words", exact: true }).click();
  await page.getByRole("button", { name: "Add words", exact: true }).click();
  const box = page.getByRole("button", { name: /Your words.*Drag to move/ });
  const left = () => box.evaluate((e) => (e as HTMLElement).style.left);
  const start = await left();
  const at = await box.boundingBox();
  if (!at) throw new Error("The words are not on the shirt");
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(at.x + at.width / 2 + 30, at.y + at.height / 2 + 30, { steps: 6 });
  await page.mouse.up();
  expect(await left()).not.toBe(start);
  await page.getByRole("button", { name: "Undo", exact: true }).filter({ visible: true }).first().click();
  expect(await left()).toBe(start);
  await box.focus();
  await page.keyboard.press("ArrowRight");
  expect(await left()).not.toBe(start);
  await page.keyboard.press("Delete");
  await expect(box).toHaveCount(0);
  await expect(page.getByText("Removed “Your words”.")).toBeVisible();
});

test("a picture goes on the shirt, is changed, and arrives with the order", async ({ page }) => {
  await page.goto("/design");
  await page.getByRole("button", { name: "Picture", exact: true }).click();
  await page.locator("input[type=file]").setInputFiles({ name: "notes.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF") });
  await expect(page.locator("p[role=alert]")).toContainText("This is a PDF file");
  await page.locator("input[type=file]").setInputFiles("public/media/notebook.jpg");
  await expect(page.getByText(/sharp/).filter({ visible: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Pencil", exact: true }).click();
  await page.getByRole("button", { name: "Circle", exact: true }).click();
  await page.getByRole("button", { name: "Check my shirt" }).click();
  const fix = page.getByRole("button", { name: /^Make it \d+ cm$/ });
  if (await fix.count()) await fix.click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your shirt is ready to print");
  await page.getByRole("button", { name: "Add to cart" }).click();
  await page.getByRole("button", { name: "Go to checkout" }).click();
  await fillAddress(page);
  const sent = page.waitForResponse((r) => r.url().includes("/api/uploads?id="));
  await page.getByRole("button", { name: "Place order" }).click();
  expect((await sent).status()).toBe(200);
  await expect(page).toHaveURL(/\/order\//);
  await expect(page.locator(".po-tees img")).toBeVisible();

  await expect(page.getByRole("link", { name: "Open at full size" })).toBeVisible();
  // Someone with the order's address sees the picture; someone with only the picture's name does not.
  const upload = new URL((await sent).url()).searchParams.get("id");
  const token = page.url().split("/").pop();
  expect((await page.request.get(`/api/uploads/${upload}?order=${token}`)).status()).toBe(200);
  expect((await page.request.get(`/api/uploads/${upload}`)).status()).toBe(404);
});

test("upload a picture from the first screen", async ({ page }) => {
  await page.goto("/");
  const upload = page.getByLabel("Upload a picture for the shirt").filter({ visible: true }).first();
  const box = await upload.boundingBox();
  if (isPhone(page)) expect(box && box.y + box.height <= 740).toBe(true);
  await upload.setInputFiles("public/media/desk.jpg");
  await expect(page).toHaveURL(/\/design$/);
  await expect(page.locator(".st-stage .st-item img")).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove a plain background" })).toBeVisible();
  // Our sample has made room for the customer's picture.
  await expect(page.locator(".st-stage .st-item")).toHaveCount(1);
});

test("upload a picture for one kind of shirt", async ({ page }) => {
  await page.goto("/shop/football-tee");
  await page.getByLabel("Upload a picture for the shirt").setInputFiles({ name: "notes.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF") });
  await expect(page).toHaveURL(/\/design$/);
  await expect(page.locator("p[role=alert]")).toContainText("Please choose a PNG, JPG or WebP picture");
  await page.locator(".st-panel input[type=file]").setInputFiles("public/media/desk.jpg");
  await expect(page.locator(".st-stage .st-item img")).toBeVisible();
  await page.getByRole("button", { name: "Shirt", exact: true }).click();
  await expect(page.getByRole("button", { name: /Football Tee/ })).toHaveAttribute("aria-pressed", "true");
});

test("find a shirt with the filter, and Back returns to it", async ({ page }) => {
  await page.goto("/");
  await goTo(page, "Shop");
  await expect(page.getByRole("status").filter({ hasText: "8 shirts" })).toBeVisible();
  await page.getByRole("link", { name: "Ready printed" }).click();
  await expect(page.getByText("3 shirts")).toBeVisible();
  await page.getByRole("link", { name: "XXL", exact: true }).click();
  await expect(page.getByText("Nothing here is in stock in size XXL right now.")).toBeVisible();
  await page.goBack();
  await page.getByRole("link", { name: /Cut leaves/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cut leaves");
  await page.getByRole("button", { name: "Add to cart" }).click();
  await expect(page.getByRole("dialog", { name: "Your cart" })).toContainText("Cut leaves");
  await page.keyboard.press("Escape");
  await page.goBack();
  await expect(page.getByText("3 shirts")).toBeVisible();
});

test("a plain shirt goes to the studio in the chosen cut and color", async ({ page }) => {
  await page.goto("/shop/tank-top");
  await page.getByRole("button", { name: "Brown" }).click();
  await page.getByRole("button", { name: "Design this shirt" }).click();
  await expect(page).toHaveURL(/\/design$/);
  await page.getByRole("button", { name: "Shirt", exact: true }).click();
  await expect(page.getByText("Color: Brown")).toBeVisible();
  await expect(page.getByRole("button", { name: /Tank Top/ })).toHaveAttribute("aria-pressed", "true");
});

test("send a message with the shirt, after looking elsewhere", async ({ page }) => {
  await page.goto("/");
  await draw(page);
  await goTo(page, "Contact");
  await page.getByRole("radio", { name: "My design" }).check();
  await page.getByLabel("Your message").fill("Will thin lines print well?");
  await goTo(page, "About");
  await expect(page.getByText("Your own drawing, on paper and on your shirt.")).toBeVisible();
  await page.getByRole("slider").press("ArrowRight");
  await goTo(page, "Contact");
  await expect(page.getByLabel("Your message")).toHaveValue("Will thin lines print well?");
  await page.getByLabel("Your name").fill("Your Name");
  await page.getByLabel("Email", { exact: true }).fill("name@example.com");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thank you, Your Name. We have your message.");
  await expect(page.getByText(/Sent with your message/)).toBeVisible();
});

test("a page that does not exist says so", async ({ page }) => {
  expect((await page.goto("/shop/nothing"))?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page is not here");
});
