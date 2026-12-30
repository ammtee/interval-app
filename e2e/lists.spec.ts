import { expect, test } from "@playwright/test";

test("see all opens the shelf as a grid, filtered the same way", async ({ page }) => {
  await page.goto("/browse");
  await page.getByRole("link", { name: "See all Sci-fi" }).click();
  await expect(page.getByRole("heading", { name: "Sci-fi" })).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(20);
  await page.getByRole("link", { name: "Back" }).click();
  await page.getByRole("button", { name: "Hollywood" }).click();
  await page.getByRole("button", { name: /Sorted by/ }).click();
  await page.getByRole("link", { name: "See all Sci-fi" }).click();
  await expect(page.getByText("Hollywood movies, best rated first")).toBeVisible();
});

test("search finds a title on the list, and offers to add one that is not", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Search your list" }).click();
  const field = page.getByRole("searchbox");
  await field.fill("la la");
  await expect(page.getByRole("link", { name: /La La Land/ })).toBeVisible();
  await field.fill("Severed thing");
  await page.getByRole("link", { name: "Look for it to add" }).click();
  await expect(page.getByRole("heading", { name: "Add a title" })).toBeVisible();
  await expect(page.getByRole("searchbox")).toHaveValue("Severed thing");
});

test("a removed title can be put back where it was", async ({ page }) => {
  await page.goto("/browse");
  const shelf = page.getByRole("region", { name: "Romance" });
  await shelf.getByRole("link", { name: /La La Land/ }).click();
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("La La Land removed")).toBeVisible();
  await expect(shelf.getByRole("heading")).toHaveText("Romance 10");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(shelf.getByRole("heading")).toHaveText("Romance 11");
  await expect(shelf.getByRole("listitem").first()).toContainText("La La Land");
  await expect(page.getByText("La La Land removed")).toHaveCount(0);
});

test("a screen that breaks says so, and can be tried again", async ({ page }) => {
  await page.goto("/browse");
  await page.evaluate(() => {
    const real = Array.prototype.map;
    Object.assign(window, { mend: () => (Array.prototype.map = real) });
    Array.prototype.map = function (this: unknown[], ...args: Parameters<typeof real>) {
      if ((this[0] as { genre?: string } | undefined)?.genre) throw new Error("broken on purpose");
      return real.apply(this, args);
    } as typeof real;
    [...document.querySelectorAll("button")].find((item) => item.textContent === "Seasons")?.click();
  });
  await expect(page.getByRole("heading", { name: "That did not work" })).toBeVisible();
  await page.evaluate(() => (window as unknown as { mend: () => void }).mend());
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("button", { name: "Seasons" })).toBeVisible();
});

test("settings change what the other person is called", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Settings" }).click();
  const name = page.getByLabel("What you call the other person");
  await name.fill("");
  await name.blur();
  await expect(name).toHaveValue("Her");
  await name.fill("Sam");
  await page.getByRole("button", { name: "They" }).click();
  await expect(page.getByText("They want this")).toBeVisible();
  await page.getByRole("link", { name: "Close" }).click();
  await page.getByRole("link", { name: "See all you both want" }).click();
  await expect(page.getByRole("button", { name: "Sam" })).toBeVisible();
});
