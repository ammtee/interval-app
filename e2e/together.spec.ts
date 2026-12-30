import { expect, test, type Page } from "@playwright/test";

const card = (page: Page) => page.locator("[data-card]:not([aria-hidden=true])");
const left = (page: Page) => page.getByText(/titles? left/);

async function openPile(page: Page) {
  await page.goto("/");
  await page.getByRole("link", { name: "Swipe to decide" }).click();
  await expect(left(page)).toHaveText("12 titles left");
}

async function drag(page: Page, distance: number, steps = 12) {
  const box = (await card(page).first().boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + distance, y, { steps });
  await page.waitForTimeout(150);
  await page.mouse.up();
}

test.describe("swipe night", () => {
  test("a short drag comes back, a long one answers", async ({ page }) => {
    await openPile(page);
    const start = (await card(page).boundingBox())!.x;
    await drag(page, 60);
    await expect.poll(async () => (await card(page).boundingBox())!.x).toBeCloseTo(start, 0);
    await expect(left(page)).toHaveText("12 titles left");
    await drag(page, -200);
    await expect(left(page)).toHaveText("11 titles left");
    await drag(page, 200);
    await expect(left(page)).toHaveText("10 titles left");
    await expect(page.locator("[data-card]")).toHaveCount(2);
  });

  test("quick taps are all counted", async ({ page }) => {
    await openPile(page);
    const no = page.getByRole("button", { name: "Not tonight", exact: true });
    for (let i = 0; i < 5; i += 1) await no.click({ delay: 0 });
    await expect(left(page)).toHaveText("7 titles left");
    await expect(page.locator("[data-card]")).toHaveCount(2);
  });

  test("a match takes over, then the pile goes on to its end", async ({ page }) => {
    await openPile(page);
    const no = page.getByRole("button", { name: "Not tonight", exact: true });
    while (!(await card(page).getByRole("heading", { name: "The Lunchbox" }).isVisible())) await no.click();
    const before = parseInt((await left(page).textContent())!);
    await page.getByRole("button", { name: "Yes", exact: true }).click();
    await expect(page.getByText("You both said yes")).toBeVisible();
    await expect(page.getByRole("region", { name: "A match" }).getByRole("heading")).toHaveText("The Lunchbox");
    await page.getByRole("button", { name: "Keep swiping" }).click();
    await expect(left(page)).toHaveText(`${before - 1} titles left`);
    for (let i = before - 1; i > 0; i -= 1) await no.click();
    await expect(page.getByText("You both said yes to")).toBeVisible();
    await expect(page.getByRole("listitem")).toHaveCount(1);
    await page.getByRole("button", { name: "Swipe these again" }).click();
    await expect(left(page)).toHaveText("12 titles left");
  });

  test("a late yes from the other person makes the match, and is shown once", async ({ page }) => {
    let round: { id: string; titleIds: string[]; matched: string[]; answers: object } | null = null;
    await page.route("**/api/swipe", async (route) => {
      if (route.request().method() === "GET") return route.fulfill({ json: { round } });
      const response = await route.fetch();
      const reply = await response.json();
      if (reply.round) round = reply.round;
      await route.fulfill({ response, json: reply });
    });
    await openPile(page);
    const name = await card(page).getByRole("heading").textContent();
    await page.getByRole("button", { name: "Yes", exact: true }).click();
    await expect(left(page)).toHaveText("11 titles left");
    await expect(page.getByText("You both said yes")).toHaveCount(0);

    // Hours later, the app comes back to the front.
    round = { ...round!, matched: [round!.titleIds[0]] };
    const back = () => page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await back();
    await expect(page.getByRole("region", { name: "A match" }).getByRole("heading")).toHaveText(name!);
    await page.getByRole("button", { name: "Keep swiping" }).click();
    await back();
    await page.waitForTimeout(500);
    await expect(page.getByText("You both said yes")).toHaveCount(0);
    await expect(left(page)).toHaveText("11 titles left");
  });

  test("an answer that is not saved brings its card back", async ({ page }) => {
    await openPile(page);
    const name = await card(page).getByRole("heading").textContent();
    await page.route("**/api/swipe", (route) => route.fulfill({ status: 502, json: {} }));
    await page.getByRole("button", { name: "Not tonight", exact: true }).click();
    await expect(page.locator("[role=alert]:not(#__next-route-announcer__)")).toContainText("Its card is back");
    await expect(left(page)).toHaveText("12 titles left");
    await expect(card(page).last().getByRole("heading")).toHaveText(name!);
  });

  test("opening it again goes on with the same pile", async ({ page }) => {
    await openPile(page);
    await page.getByRole("button", { name: "Not tonight", exact: true }).click();
    await expect(left(page)).toHaveText("11 titles left");
    await page.getByRole("link", { name: "Close" }).click();
    await page.getByRole("link", { name: "Swipe to decide" }).click();
    await expect(left(page)).toHaveText("11 titles left");
  });

  test("a pile the other person started is told of, and can be joined", async ({ page }) => {
    await page.route("**/api/swipe", (route) =>
      route.fulfill({ json: { round: { id: "00000000-0000-4000-8000-000000000002", titleIds: ["klaus", "dark", "whiplash"], startedAt: Date.now(), answers: {}, matched: [] } } }),
    );
    await page.goto("/browse");
    const link = page.getByRole("link", { name: "Swipe", exact: true });
    // Again until the page is listening.
    await expect(async () => {
      await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
      await expect(link).toBeVisible({ timeout: 500 });
    }).toPass();
    await link.click();
    await expect(left(page)).toHaveText("3 titles left");
    await expect(card(page).getByRole("heading")).toHaveText("Klaus");
  });
});

test.describe("watch together", () => {
  test("both ready starts the countdown, then the clock, then an interval", async ({ page }) => {
    await page.goto("/title/la-la-land");
    await page.getByRole("link", { name: "Watch together" }).click();
    await expect(page.getByText("Get ready")).toBeVisible();
    await expect(page.getByText("She’s ready")).toBeVisible();
    await page.getByRole("button", { name: "I’m ready" }).first().click();
    await expect(page.getByText("Fingers on play")).toBeVisible();
    await expect(page.getByText("You’re in step")).toBeVisible({ timeout: 6000 });
    await expect(page.getByRole("timer")).toContainText("0:00:01");
    await page.getByRole("button", { name: "Take an interval" }).click();
    await expect(page.getByText(/Pause your film at 0:00:0\d. She sees this too./)).toBeVisible();
    await page.getByRole("button", { name: "Start again together" }).click();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByText("Tea, snacks or a phone call")).toBeVisible();
    await page.getByRole("link", { name: "Leave" }).click();
    await expect(page).toHaveURL(/la-la-land$/);
  });

  test("being ready first waits, and can be taken back", async ({ page }) => {
    await page.goto("/title/dark/together");
    await page.getByRole("button", { name: "I’m ready" }).last().click();
    await expect(page.getByText("Waiting for her")).toBeVisible();
    await page.getByRole("button", { name: "Not ready yet" }).click();
    await expect(page.getByText(/Open the episode/)).toBeVisible();
  });
});
