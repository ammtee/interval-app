import { expect, test } from "@playwright/test";

test("every doubt is answered before anything can be added", async ({ page }) => {
  await page.goto("/import");
  const westworld = page.getByRole("group", { name: /Westworld/ });
  await expect(westworld.getByText("Listed twice in your note")).toBeVisible();
  await expect(page.getByRole("button", { name: "3 left to answer" })).toBeVisible();

  await westworld.getByRole("button", { name: "Westworld, 1973, movie" }).click();
  await westworld.getByRole("button", { name: "Westworld, 2016, season" }).click();
  await expect(page.getByRole("button", { name: "2 left to answer" })).toBeVisible();
  // Taking both back leaves it unanswered again.
  await westworld.getByRole("button", { name: "Westworld, 1973, movie" }).click();
  await westworld.getByRole("button", { name: "Westworld, 2016, season" }).click();
  await expect(page.getByRole("button", { name: "3 left to answer" })).toBeVisible();
  await westworld.getByRole("button", { name: "Westworld, 2016, season" }).click();

  await page.getByRole("group", { name: /Aladdin/ }).getByRole("button", { name: "Leave out" }).click();
  // The rest of the way by keyboard, with the real search.
  const unknown = page.getByRole("group", { name: /Night Train/ });
  await unknown.getByRole("button", { name: "Look for it" }).press("Enter");
  await expect(unknown.getByRole("searchbox")).toBeFocused();
  await unknown.getByRole("searchbox").fill("the menu");
  await unknown.getByRole("button", { name: /The Menu, 2022/ }).press("Enter");
  await expect(page.getByRole("button", { name: "Add all 301" })).toBeVisible();
});
