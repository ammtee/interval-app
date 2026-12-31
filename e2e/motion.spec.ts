import { expect, test, type Page } from "@playwright/test";

const flying = (page: Page) => page.locator("[data-part=poster]");
const poster = (page: Page, id: string) => page.locator(`main [data-poster="${id}"]`).first();

async function browse(page: Page) {
  await page.goto("/browse");
  await poster(page, "la-la-land").scrollIntoViewIfNeeded();
}

/** A tap that does not move the page first. */
const tap = (page: Page, id: string) =>
  poster(page, id).evaluate((element) => element.closest("a")!.click());

async function settled(page: Page, id: string) {
  await expect(flying(page)).toBeHidden();
  await expect(page.locator("[data-arriving]")).toHaveCount(0);
  await expect(poster(page, id)).toHaveCSS("opacity", "1");
}

test("a poster grows into its page and shrinks back into its place", async ({ page }) => {
  await browse(page);
  const before = (await poster(page, "la-la-land").boundingBox())!;
  await tap(page, "la-la-land");
  await expect(flying(page)).toBeVisible();
  await expect(page).toHaveURL(/la-la-land/);
  await expect(flying(page)).toBeHidden();
  await expect(page.getByRole("heading", { name: "La La Land" })).toBeVisible();

  // The phone's back gesture arrives as the same event as this one.
  await page.evaluate(() => history.back());
  await expect(flying(page)).toBeVisible();
  await settled(page, "la-la-land");
  const after = (await poster(page, "la-la-land").boundingBox())!;
  expect(after.x).toBeCloseTo(before.x, 0);
  expect(after.y).toBeCloseTo(before.y, 0);
});

test("going back while the poster is still growing turns it round", async ({ page }) => {
  await browse(page);
  await tap(page, "la-la-land");
  await expect(page).toHaveURL(/la-la-land/);
  await page.evaluate(() => history.back());
  await expect(page).toHaveURL(/browse/);
  await settled(page, "la-la-land");
  await tap(page, "la-la-land");
  await expect(page.getByRole("link", { name: "Watch together" })).toBeVisible();
  await expect(flying(page)).toBeHidden();
});

test("with reduced motion nothing flies", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await browse(page);
  await tap(page, "la-la-land");
  await expect(flying(page)).toBeHidden({ timeout: 1 });
  await expect(page.getByRole("link", { name: "Watch together" })).toBeVisible();
  await page.goBack();
  await settled(page, "la-la-land");
});

test("a finished title lifts out of the list and the next one takes its place", async ({ page }) => {
  await browse(page);
  const shelf = page.getByRole("region", { name: "Romance" });
  const place = (await shelf.getByRole("listitem").first().boundingBox())!;
  await expect(shelf.getByRole("heading")).toHaveText("Romance 11");
  await tap(page, "la-la-land");
  await page.getByRole("button", { name: "Mark watched" }).click();
  await expect(page.getByText("You both watched this")).toBeVisible();
  await page.goBack();
  await expect(shelf.getByRole("heading")).toHaveText("Romance 10");
  await expect(page.locator('[data-poster="la-la-land"]')).toHaveCount(0);
  await expect
    .poll(async () => (await shelf.getByRole("listitem").first().boundingBox())!.x)
    .toBeCloseTo(place.x, 0);
});

test("opening Home shows its picture at once, and only a new pick fades in", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Shuffle" })).toBeVisible();
  await expect(page.locator("main .arrive-art")).toHaveCount(0);
  await page.getByRole("button", { name: "Shuffle" }).click();
  await expect(page.locator("main .arrive-art")).toHaveCount(1);
});
