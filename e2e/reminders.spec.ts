import { expect, test, type Page } from "@playwright/test";

/** A browser with push, but no real push service. */
async function pretend(page: Page, permission: "default" | "denied", answer: "granted" | "denied" = "granted") {
  await page.addInitScript(([now, next]) => {
    let subscription: object | null = null;
    const made = {
      endpoint: "https://fcm.googleapis.com/test",
      toJSON: () => ({ endpoint: "https://fcm.googleapis.com/test", keys: { p256dh: "p", auth: "a" } }),
      unsubscribe: async () => { subscription = null; return true; },
    };
    const registration = { pushManager: { getSubscription: async () => {
      const now = subscription;
      // Only the first look is slow.
      if ((window as unknown as { slow?: boolean }).slow) { (window as unknown as { slow?: boolean }).slow = false; await new Promise((resolve) => setTimeout(resolve, 2500)); }
      return now;
    }, subscribe: async () => (subscription = made) } };
    const worker = { register: async () => registration, getRegistration: async () => registration, ready: Promise.resolve(registration) };
    Object.defineProperty(navigator, "serviceWorker", { value: worker });
    Object.defineProperty(window, "PushManager", { value: class {} });
    const notification = { permission: now, requestPermission: async () => (notification.permission = next) };
    Object.defineProperty(window, "Notification", { value: notification });
  }, [permission as string, answer as string] as const);
  await page.goto("/settings");
}
const toggle = (page: Page) => page.getByRole("switch", { name: /Tell me on release day/ });

test("reminders are off until they are turned on, and a test can be sent", async ({ page }) => {
  await pretend(page, "default");
  await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
  await expect(page.getByRole("button", { name: "Send a test" })).toHaveCount(0);
  await toggle(page).focus();
  await page.keyboard.press("Space");
  await expect(toggle(page)).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Send a test" }).press("Enter");
  await expect(page.getByText("Sent. It should be here in a moment.")).toBeVisible();
  await page.screenshot({ path: `test-results/screens/${test.info().project.name}-reminders-on.png`, fullPage: true });
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
});
test("a refused permission is explained", async ({ page }) => {
  await pretend(page, "default", "denied");
  await toggle(page).click();
  await expect(page.getByText("Notifications are blocked for Interval")).toBeVisible();
  await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
  await page.screenshot({ path: `test-results/screens/${test.info().project.name}-reminders-blocked.png`, fullPage: true });
});
test("a device that was not saved is not shown as on", async ({ page }) => {
  await page.route("**/api/reminders", (route) => route.fulfill({ status: 502 }));
  await pretend(page, "default");
  await toggle(page).click();
  await expect(page.getByText("That did not work, and nothing was changed")).toBeVisible();
  await expect(toggle(page)).toHaveAttribute("aria-checked", "false");
});
test("a tap counts even before the device has answered", async ({ page }) => {
  await page.addInitScript(() => { (window as unknown as { slow: boolean }).slow = true; });
  await pretend(page, "default");
  await toggle(page).click();
  await expect(toggle(page)).toHaveAttribute("aria-checked", "true");
  // The late answer about how it was before must not turn it off again.
  await page.waitForTimeout(3000);
  await expect(toggle(page)).toHaveAttribute("aria-checked", "true");
});
test("the daily job answers nobody without its secret", async ({ request }) => {
  expect((await request.get("/api/daily")).status()).toBe(401);
  expect((await request.get("/api/daily", { headers: { authorization: "Bearer guess" } })).status()).toBe(401);
});
test("credits open from Settings and close again", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("link", { name: /Credits/ }).press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "Credits" })).toBeVisible();
  await expect(page.getByText("Information courtesy of IMDb")).toBeVisible();
  await expect(page.getByAltText("TMDB")).toBeVisible();
  await page.getByRole("link", { name: "Close" }).click();
  await expect(page).toHaveURL(/\/settings$/);
});
