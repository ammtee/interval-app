import { expect, test } from "@playwright/test";
import { open } from "./pages";

test("a long shelf has its full length from the start, and fills as it is scrolled", async ({ page }) => {
  await open(page, "/browse");
  const shelf = page.getByRole("region", { name: "Sci-fi" });
  const row = shelf.getByRole("list");
  const length = () => row.evaluate((element) => element.scrollWidth);
  const before = await length();
  await row.evaluate((element) => element.scrollTo({ left: element.scrollWidth }));
  await expect(shelf.getByRole("listitem")).toHaveCount(20);
  await expect(shelf.getByRole("listitem").last()).toBeInViewport();
  // Nothing moved under the finger.
  expect(Math.abs((await length()) - before)).toBeLessThanOrEqual(1);
});

test("the keyboard reaches the last title of a long shelf", async ({ page }) => {
  await open(page, "/browse");
  const shelf = page.getByRole("region", { name: "Sci-fi" });
  await shelf.getByRole("link").first().focus();
  for (let press = 0; press < 20; press += 1) {
    await page.keyboard.press("Tab");
    await page.waitForTimeout(60);
  }
  await expect(shelf.getByRole("listitem").last().getByRole("link")).toBeFocused();
});

test("the shelf on Home does the same", async ({ page }) => {
  await open(page, "/");
  const row = page.getByRole("region", { name: /you both want/ }).getByRole("list");
  const length = () => row.evaluate((element) => element.scrollWidth);
  const before = await length();
  await row.evaluate((element) => element.scrollTo({ left: element.scrollWidth }));
  // Twelve in all, and one of them is the pick above.
  await expect(row.getByRole("listitem")).toHaveCount(11);
  expect(Math.abs((await length()) - before)).toBeLessThanOrEqual(1);
});

for (const path of ["/browse", "/s/sample-link-for-friends"]) {
  test(`no shelf on ${path} grows taller when the rest of it is drawn`, async ({ page }) => {
    // Every height the page has, from its very first frame.
    await page.addInitScript(() => {
      const seen = new Set<number>();
      (window as unknown as { heights: Set<number> }).heights = seen;
      const look = () => {
        const main = document.querySelector("main:not([aria-busy])");
        if (main?.scrollHeight && document.fonts.status === "loaded" && main.querySelector("section li")) seen.add(Math.round(main.scrollHeight));
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await open(page, path);
    await page.evaluate(() => document.fonts.ready);
    for (const row of await page.locator("main section ol").all()) {
      await row.evaluate((element) => element.scrollTo({ left: element.scrollWidth }));
    }
    await expect(page.locator("main section ol > li[aria-hidden]")).toHaveCount(0);
    const heights = await page.evaluate(() => [...(window as unknown as { heights: Set<number> }).heights]);
    expect(heights.length).toBeGreaterThan(0);
    // One pixel is rounding. A line of text is 15 or more.
    expect(Math.max(...heights) - Math.min(...heights), String(heights)).toBeLessThanOrEqual(1);
  });
}
