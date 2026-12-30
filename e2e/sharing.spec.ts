import { expect, test } from "@playwright/test";

const link = "/s/sample-link-for-friends";

test("friends can look through the shelves and search, and see TMDB's score", async ({ page }) => {
  await page.goto(link);
  await expect(page.getByText("TMDB 7.0").first()).toBeVisible();
  await expect(page.getByText(/IMDb/)).toHaveCount(0);
  await page.getByRole("button", { name: "Games" }).click();
  await expect(page.getByText("Stardew Valley, 2016")).toBeVisible();
  await page.getByRole("button", { name: "Search this list" }).click();
  await page.getByRole("searchbox").fill("whip");
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await expect(page.getByRole("listitem")).toContainText("Whiplash");
  await page.getByRole("searchbox").fill("not there");
  await expect(page.getByText("“not there” is not on this list")).toBeVisible();
  await page.getByRole("button", { name: "Close search" }).click();
  await expect(page.getByRole("button", { name: "Movies" })).toBeVisible();
});

test("a link that was turned off shows nothing", async ({ page }) => {
  await page.goto("/s/turned-off");
  await expect(page.getByRole("heading", { name: "Nothing to see here" })).toBeVisible();
});

test("the friends' address is not passed on, indexed or framed", async ({ request }) => {
  const headers = (await request.get(link)).headers();
  expect(headers["referrer-policy"]).toBe("no-referrer");
  expect(headers["x-robots-tag"]).toContain("noindex");
  expect(headers["x-frame-options"]).toBe("DENY");
});

test("the friends' link is turned on, copied, replaced and turned off", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/settings");
  const toggle = page.getByRole("switch", { name: /Link to view the list/ });
  await expect(toggle).toHaveAttribute("aria-checked", "false");
  await toggle.click();
  const copied = async () => {
    await page.getByRole("button", { name: "Copy the link" }).click();
    await expect(page.getByText("The link is copied.")).toBeVisible();
    return page.evaluate(() => navigator.clipboard.readText());
  };
  const first = await copied();
  expect(first).toMatch(/\/s\/[\w-]{22}$/);
  await page.getByRole("button", { name: "Replace it" }).click();
  await expect(page.getByText(/The old one no longer works/)).toBeVisible();
  expect(await copied()).not.toBe(first);
  await toggle.click();
  await expect(page.getByRole("button", { name: "Copy the link" })).toHaveCount(0);
});

test("offline, the friends' link is not changed", async ({ page, context }) => {
  await page.goto("/settings");
  await context.setOffline(true);
  await page.getByRole("switch", { name: /Link to view the list/ }).click();
  await expect(page.locator("[role=alert]:not(#__next-route-announcer__)")).toContainText("You’re offline");
  await expect(page.getByRole("switch", { name: /Link to view the list/ })).toHaveAttribute("aria-checked", "false");
});

test("joining leads to a list, and asks what to call the other person", async ({ page }) => {
  await page.goto("/invite#00000000-0000-4000-8000-000000000003");
  await page.getByRole("button", { name: "Join with Google" }).click();
  await expect(page.getByText(/You share this list now/)).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link", { name: "Choose", exact: true }).click();
  await expect(page.getByLabel("What you call the other person")).toBeVisible();
});

test("removing the other person asks first, then offers the invite again", async ({ page }) => {
  await page.goto("/settings");
  const remove = page.getByRole("button", { name: "Remove her from this list" });
  await remove.click();
  await expect(page.getByText(/She will no longer see this list/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(remove).toBeFocused();
  await remove.click();
  await page.getByRole("button", { name: "Remove her", exact: true }).click();
  await expect(page.getByText("She’s no longer on your list.")).toBeVisible();
  await expect(remove).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Send the invite" })).toBeVisible();
});

test("offline, nobody is removed", async ({ page, context }) => {
  await page.goto("/settings");
  await page.getByRole("button", { name: "Remove her from this list" }).click();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Remove her", exact: true }).click();
  await expect(page.locator("[role=alert]:not(#__next-route-announcer__)")).toContainText("You’re offline");
  await expect(page.getByRole("button", { name: "Remove her", exact: true })).toBeVisible();
});
