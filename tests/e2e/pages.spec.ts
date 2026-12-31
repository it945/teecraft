import { expect, test } from "@playwright/test";

const PAGES = ["/", "/shop", "/shop/regular-tee", "/shop/three-trees", "/design", "/checkout", "/about", "/contact"];

for (const path of PAGES) {
  test(`${path} fits, can be tapped and reports no errors`, async ({ page }) => {
    const problems: string[] = [];
    page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
    page.on("pageerror", (e) => problems.push(e.message));
    const small = (page.viewportSize()?.width ?? 0) < 900;
    for (const width of small ? [320, 375, 768] : [900, 1280, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      const found = await page.evaluate(() => {
        const tiny = [...document.querySelectorAll<HTMLElement>("button, a, input, textarea")].filter((e) => {
          const r = e.getBoundingClientRect();
          // Links inside a sentence, items on the shirt and hidden parts have no size rule.
          if (!r.width || getComputedStyle(e).visibility === "hidden" || e.closest("[inert]") || e.matches(".tc-inline, .st-box, .hm-skip, [type=color], [type=checkbox], [type=file]")) return false;
          return r.width < 47.5 || r.height < 47.5;
        });
        return { sideways: document.documentElement.scrollWidth - innerWidth, tiny: tiny.map((e) => e.getAttribute("aria-label") ?? e.textContent) };
      });
      expect(found, `${path} at ${width}`).toEqual({ sideways: 0, tiny: [] });
    }
    expect(problems).toEqual([]);
  });
}

test("the first screen shows the shirt, its price and the way to buy", async ({ page }) => {
  await page.goto("/");
  const size = page.viewportSize();
  for (const part of [page.getByTestId("draw-area"), page.getByText("$24.00").filter({ visible: true }).first(), page.getByRole("button", { name: "Add to cart", exact: true }).first()]) {
    const box = await part.boundingBox();
    expect(box && size && box.y >= 0 && box.y + box.height <= size.height).toBe(true);
  }
});

test("the film rests for visitors who prefer less motion", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Play the film" })).toBeVisible();
  expect(await page.locator(".hm-screen video").evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  await context.close();
});

test("search engines stay out while the prices are samples", async ({ request }) => {
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /");
  expect(await (await request.get("/api/health")).json()).toEqual({ ok: true, data: "sample", samplePrices: true, payments: "not set" });
});
