import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/foundation$/);
  await page.evaluate(() => document.fonts.ready);
});

test("titles are drawn in the real Coolvetica", async ({ page }) => {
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
  expect(font.family.toLowerCase()).toContain("coolvetica");
  expect(font.status).toEqual(["loaded"]);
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
