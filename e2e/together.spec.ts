import { expect, test, type Page } from "@playwright/test";

const card = (page: Page) => page.locator("[data-card]:not([aria-hidden=true])");
const left = (page: Page) => page.getByText(/titles? left/);

async function openPile(page: Page) {
  await page.goto("/both");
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
    await no.click();
    await no.click();
    await page.getByRole("button", { name: "Yes", exact: true }).click();
    await expect(page.getByText("You both said yes")).toBeVisible();
    await expect(page.getByRole("region", { name: "A match" }).getByRole("heading")).toHaveText("The Lunchbox");
    await page.getByRole("button", { name: "Keep swiping" }).click();
    await expect(left(page)).toHaveText("9 titles left");
    for (let i = 9; i > 0; i -= 1) await no.click();
    await expect(page.getByText("You both said yes to")).toBeVisible();
    await expect(page.getByRole("listitem")).toHaveCount(1);
    await page.getByRole("button", { name: "Swipe these again" }).click();
    await expect(left(page)).toHaveText("12 titles left");
  });

  test("a late yes from the other person makes the match", async ({ page }) => {
    await openPile(page);
    await page.getByRole("button", { name: "Yes", exact: true }).click();
    await expect(page.getByText("You both said yes")).toHaveCount(0);
    await page.getByRole("button", { name: "Test" }).click();
    await page.getByRole("button", { name: "Say yes, late, to Interstellar" }).click();
    await expect(page.getByText("You both said yes")).toBeVisible();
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
