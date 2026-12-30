import { expect, test } from "@playwright/test";

const row = (id: string, title: string) => ({
  id, title, kind: "movie", region: "hollywood", genre: "Drama", releaseYear: 2014, posterUrl: null, tint: null,
});

test("a search shows it is working, then its results", async ({ page }) => {
  let answer = () => {};
  const held = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/search?*", async (route) => {
    await held;
    await route.fulfill({ json: { results: [row("movie-1", "Zed")], missing: "games" } });
  });
  await page.goto("/add");
  await page.getByLabel("Movie, season, anime or game").fill("zed");
  await expect(page.getByText("Searching")).toBeAttached();
  answer();
  await expect(page.getByRole("button", { name: "Add Zed" })).toBeVisible();
  await expect(page.getByText("Games could not be searched just now.")).toBeVisible();
});

test("a slow old answer never replaces a newer one", async ({ page }) => {
  await page.route("**/api/search?*", async (route) => {
    const words = new URL(route.request().url()).searchParams.get("q")!;
    if (words === "first") await new Promise((resolve) => setTimeout(resolve, 900));
    await route.fulfill({ json: { results: [row("movie-1", words)], missing: null } }).catch(() => {});
  });
  await page.goto("/add");
  const field = page.getByLabel("Movie, season, anime or game");
  await Promise.all([page.waitForRequest("**/api/search?q=first"), field.fill("first")]);
  await field.fill("second");
  await expect(page.getByRole("button", { name: "Add second" })).toBeVisible();
  await page.waitForTimeout(1000);
  await expect(page.getByRole("button", { name: "Add first" })).toHaveCount(0);
});

test("a failed search can be tried again", async ({ page }) => {
  let fail = true;
  await page.route("**/api/search?*", (route) =>
    fail ? route.fulfill({ status: 502, json: {} }) : route.fulfill({ json: { results: [row("movie-1", "Zed")], missing: null } }),
  );
  await page.goto("/add");
  await page.getByLabel("Movie, season, anime or game").fill("zed");
  await expect(page.getByText("The search did not work")).toBeVisible();
  fail = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("button", { name: "Add Zed" })).toBeVisible();
});

test("being offline is said plainly", async ({ page, context }) => {
  await page.goto("/add");
  await page.getByLabel("Movie, season, anime or game").click();
  await context.setOffline(true);
  await page.getByLabel("Movie, season, anime or game").fill("zed");
  await expect(page.getByText("You’re offline")).toBeVisible();
});
