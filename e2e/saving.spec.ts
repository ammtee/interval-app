import { expect, test, type Page, type Route } from "@playwright/test";

type Sent = { type: string; id: string };
const sent = (route: Route) => route.request().postDataJSON() as Sent;
const bar = (page: Page) => page.getByRole("button", { name: "You want this" });
const notice = (page: Page) => page.locator("[role=alert]:not(#__next-route-announcer__)");

/** Answers each change as told, and remembers what was sent. */
async function answer(page: Page, reply: (change: Sent, route: Route) => Promise<void> | void) {
  const all: Sent[] = [];
  await page.route("**/api/list", async (route) => {
    all.push(sent(route));
    await reply(sent(route), route);
  });
  return all;
}
const ok = (route: Route) => route.fulfill({ json: {} });
const fail = (route: Route) => route.fulfill({ status: 502, json: {} });

test("a change shows before it is saved", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await answer(page, async (_, route) => {
    await held;
    await ok(route);
  });
  await page.goto("/title/whiplash");
  await bar(page).click();
  await expect(page.getByText("You both want this")).toBeVisible();
  release();
  await expect(notice(page)).toHaveCount(0);
});

test("a change that fails goes back, says so, and can be tried again", async ({ page }) => {
  let broken = true;
  const all = await answer(page, (_, route) => (broken ? fail(route) : ok(route)));
  await page.goto("/title/whiplash");
  await bar(page).click();
  await expect(notice(page)).toContainText("The change to Whiplash was not saved, so it was put back.");
  await expect(page.getByText("She wants this")).toBeVisible();
  expect(all).toHaveLength(2);
  broken = false;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("You both want this")).toBeVisible();
  await expect(notice(page)).toHaveCount(0);
  await page.waitForTimeout(300);
  await expect(page.getByText("You both want this")).toBeVisible();
});

test("only the change that failed goes back", async ({ page }) => {
  await answer(page, (change, route) => (change.type === "want" ? fail(route) : ok(route)));
  await page.goto("/title/whiplash");
  await bar(page).click();
  await page.getByRole("button", { name: "Edit note" }).click();
  await page.getByLabel("Your note").fill("Louder");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(notice(page)).toBeVisible();
  await expect(page.getByText("She wants this")).toBeVisible();
  await expect(page.getByText("Louder")).toBeVisible();
});

test("a note that was not saved is back in its field", async ({ page }) => {
  await answer(page, (_, route) => fail(route));
  await page.goto("/title/whiplash");
  await page.getByRole("button", { name: "Edit note" }).click();
  await page.getByLabel("Your note").fill("A long thought");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(notice(page)).toContainText("Your note on Whiplash was not saved.");
  await expect(page.getByLabel("Your note")).toHaveValue("A long thought");
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByText("Watch with the good speakers")).toBeVisible();
});

test("a title that was not removed comes back, without an offer to undo", async ({ page }) => {
  await answer(page, (_, route) => fail(route));
  await page.goto("/browse");
  const shelf = page.getByRole("region", { name: "Romance" });
  await shelf.getByRole("link", { name: /La La Land/ }).click();
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(notice(page)).toContainText("La La Land was not removed, so it is back on your list.");
  await expect(page.getByRole("button", { name: "Undo" })).toHaveCount(0);
  await expect(shelf.getByRole("listitem")).toHaveCount(11);
});

test("titles are added side by side, and only the one that failed goes", async ({ page }) => {
  let first = "";
  await answer(page, async (change, route) => {
    first ||= change.id;
    if (change.id === first) await fail(route);
    else await ok(route);
  });
  await page.goto("/add");
  await page.getByRole("searchbox").fill("the me");
  await page.getByRole("button", { name: "Add The Meg" }).click();
  await expect(page.getByText("Added to Hollywood, Action")).toBeVisible();
  await page.getByRole("button", { name: "Add The Medium" }).click();
  await expect(notice(page)).toContainText("The Meg was not added.");
  await expect(page.getByRole("button", { name: "Add The Meg" })).toBeVisible();
  await expect(page.getByText("Added to Horror")).toBeVisible();
});

test("a title the other person removed leaves, and says so", async ({ page }) => {
  await answer(page, (_, route) => route.fulfill({ status: 410, json: {} }));
  await page.goto("/title/whiplash");
  await bar(page).click();
  await expect(notice(page)).toContainText("Whiplash is no longer on your list.");
  await expect(bar(page)).toHaveCount(0);
});

test("signed out, it says so and leads to signing in", async ({ page }) => {
  await answer(page, (_, route) => route.fulfill({ status: 401, json: {} }));
  await page.goto("/title/whiplash");
  await bar(page).click();
  await expect(notice(page)).toContainText("You’re signed out, so that was not saved.");
  await expect(page.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/sign-in");
});

test("offline, nothing changes and nothing is sent", async ({ page, context }) => {
  const all = await answer(page, (_, route) => ok(route));
  await page.goto("/title/whiplash");
  await expect(bar(page)).toBeVisible();
  await context.setOffline(true);
  await expect(page.getByText("You’re offline. You can look, but not change anything.")).toBeVisible();
  await bar(page).click();
  await expect(notice(page)).toContainText("You’re offline, so nothing was changed.");
  await expect(page.getByText("She wants this")).toBeVisible();
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(bar(page)).toBeVisible();
  expect(all).toEqual([]);
  await context.setOffline(false);
  await expect(page.getByText("You’re offline. You can look, but not change anything.")).toHaveCount(0);
});

test("only what was changed in the details is sent", async ({ page }) => {
  const all = await answer(page, (_, route) => ok(route));
  await page.goto("/title/whiplash/edit");
  await page.getByLabel("Year").fill("2015");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(/\/title\/whiplash$/);
  await expect.poll(() => all).toEqual([{ type: "edit", id: "whiplash", details: { releaseYear: 2015 } }]);
});

test("adding takes one tap once the results are there", async ({ page }) => {
  await page.goto("/browse");
  const start = Date.now();
  await page.getByRole("link", { name: "Add" }).click();
  await page.getByRole("searchbox").pressSequentially("the meg", { delay: 60 });
  await page.getByRole("button", { name: "Add The Meg" }).click();
  await expect(page.getByText("Added to Hollywood, Action")).toBeVisible();
  expect(Date.now() - start).toBeLessThan(5000);
});
