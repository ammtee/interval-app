import { existsSync } from "node:fs";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/foundation");
  await page.evaluate(() => document.fonts.ready);
});

// The font may not be passed on, so a copy of this project may be without the file.
const expected = existsSync("public/fonts/coolvetica.woff2") ? "coolvetica" : "inter tight";

test(`titles are drawn in ${expected}`, async ({ page }) => {
  const title = page.getByRole("heading", { name: "What fits tonight?" });
  const font = await title.evaluate((element) => {
    const style = getComputedStyle(element);
    const family = style.fontFamily.split(",")[0].replace(/["']/g, "").trim();
    const faces = [...document.fonts].filter(
      (face) => face.family.replace(/["']/g, "") === family,
    );
    return {
      family,
      status: faces.map((face) => face.status),
      spacing: parseFloat(style.letterSpacing) / parseFloat(style.fontSize),
    };
  });
  expect(font.family.toLowerCase()).toContain(expected);
  expect(font.status).toContain("loaded");
  expect(font.spacing).toBeCloseTo(0.01);
});

test("nothing scrolls sideways", async ({ page }, testInfo) => {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
  await page.screenshot({
    path: `test-results/foundation-${testInfo.project.name}.png`,
    fullPage: true,
  });
});

test("a running clock keeps its width", async ({ page }) => {
  const widths = await page
    .getByTestId("clock")
    .locator("[aria-hidden]")
    .evaluateAll((clocks) =>
      clocks.map((clock) => clock.getBoundingClientRect().width),
    );
  expect(widths).toHaveLength(2);
  expect(widths[0]).toBeCloseTo(widths[1], 1);
});
