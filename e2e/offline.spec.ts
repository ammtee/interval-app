import { expect, test, type Page } from "@playwright/test";

test.use({ serviceWorkers: "allow" });

/** Opens the app once with a connection, until the worker and the saved list are ready. */
async function ready(page: Page) {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(async () => (await caches.match("/saved-list")) !== undefined)).toBe(true);
}

test("the app can be installed with the Pause icon", async ({ page, request }) => {
  await page.goto("/");
  const address = await page.locator('link[rel="manifest"]').getAttribute("href");
  const manifest = await (await request.get(address!)).json();
  expect(manifest).toMatchObject({ name: "Interval", id: "/", start_url: "/", display: "standalone" });
  expect(manifest.icons.map((icon: { purpose: string }) => icon.purpose)).toEqual(expect.arrayContaining(["any", "maskable", "monochrome"]));
  for (const { src } of manifest.icons) {
    expect((await request.get(src)).headers()["content-type"], src).toBe("image/png");
  }
});

const screens: [path: string, words: string | RegExp][] = [
  ["/", "Watch tonight"],
  ["/browse", "Movies"],
  ["/both", "You both want"],
  ["/finished", "Finished"],
  ["/all?kind=movie&genre=Sci-fi", "Sci-fi"],
  ["/search", /search/i],
  ["/tonight", /fits tonight/i],
  ["/title/whiplash", "Whiplash"],
  ["/title/dark/season", "Dark"],
];

/** Pictures the browser gave up on, which it marks with a torn-page icon. */
const broken = (page: Page) =>
  page.evaluate(() => [...document.images].filter((image) => image.complete && image.currentSrc && !image.naturalWidth && image.checkVisibility()).length);

test("every screen of the list opens afresh without a connection", async ({ page, context }) => {
  await ready(page);
  await context.setOffline(true);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const [path] of screens) {
    await page.goto(path);
    await expect(page.getByText("You’re offline. You can look"), path).toBeVisible();
    await expect(page.locator("main:visible"), path).not.toHaveAttribute("aria-busy", "true");
    await expect(page.getByText("This needs a connection"), path).toHaveCount(0);
    await expect.poll(() => broken(page), path).toBe(0);
    expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe(path);
  }
  await page.goto("/title/whiplash");
  await expect(page.getByRole("heading", { level: 1, name: "Whiplash" })).toBeVisible();
  await page.goto("/all?kind=movie&genre=Sci-fi");
  await expect(page.getByRole("heading", { level: 1, name: "Sci-fi" })).toBeVisible();
  expect(errors).toEqual([]);
});

test("a connection that never answers gives way to the saved list", async ({ page, context }) => {
  await ready(page);
  let asked = 0;
  await context.route((url) => url.pathname === "/browse", () => void asked++);
  await page.goto("/browse");
  await expect(page.getByText("The connection is slow")).toBeVisible();
  await expect(page.getByRole("button", { name: "Movies" })).toBeVisible();
  expect(asked).toBeGreaterThan(0);
});

test("links and Back work without a connection", async ({ page, context }) => {
  await ready(page);
  await context.setOffline(true);
  await page.goto("/browse");
  await page.getByRole("listitem").getByRole("link").first().click();
  await expect(page).toHaveURL(/\/title\//);
  await expect(page.getByRole("heading", { level: 1 }).filter({ visible: true })).toBeVisible();
  await page.getByRole("link", { name: "Back" }).click();
  await expect(page).toHaveURL(/\/browse$/);
  await expect(page.getByRole("button", { name: "Movies" })).toBeVisible();
});

test("losing the connection while the app is open", async ({ page, context }) => {
  await ready(page);
  await context.setOffline(true);
  await expect(page.getByText("You’re offline. You can look")).toBeVisible();
  await page.getByRole("link", { name: /tonight/ }).first().click();
  await expect(page).toHaveURL(/\/title\//);
  await expect(page.getByRole("heading", { level: 1 }).filter({ visible: true })).toBeVisible();
  await page.getByRole("button", { name: /Mark/ }).click();
  await expect(page.getByText("so nothing was changed")).toBeVisible();
});

test("a screen that changes the list says it needs a connection", async ({ page, context }) => {
  await ready(page);
  await context.setOffline(true);
  await page.goto("/add");
  await expect(page.getByRole("heading", { name: "This needs a connection" })).toBeVisible();
  await page.getByRole("link", { name: "Browse your list" }).click();
  await expect(page.getByRole("button", { name: "Movies" })).toBeVisible();
});

test("a kept poster stands in for any size, and a missing one gives way to the title", async ({ page, context }) => {
  await ready(page);
  await page.evaluate(async () => {
    const picture = await (await fetch("/icons/icon-192.png")).blob();
    await (await caches.open("interval-posters")).put("https://image.tmdb.org/t/p/w342/kept.jpg", new Response(picture));
  });
  await context.setOffline(true);
  const load = (src: string) =>
    page.evaluate((address) => new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve("shown");
      image.onerror = () => resolve("missing");
      image.src = address;
    }), src);
  expect(await load("https://image.tmdb.org/t/p/w500/kept.jpg")).toBe("shown");
  expect(await load("https://image.tmdb.org/t/p/w500/other.jpg")).toBe("missing");
  // The sample posters are not kept, so the blank panel takes over.
  await page.goto("/browse");
  await expect(page.locator("li span[aria-hidden]", { hasText: "Interstellar" }).first()).toBeVisible();
});

test("nothing private is saved apart from the one list, and signing out clears it", async ({ page, context }) => {
  await ready(page);
  await page.goto("/browse");
  await page.goto("/s/sample-link-for-friends");
  const saved = () =>
    page.evaluate(async () => {
      const found: string[] = [];
      for (const name of await caches.keys()) {
        for (const { url } of await (await caches.open(name)).keys()) found.push(new URL(url).pathname);
      }
      return found;
    });
  const paths = await saved();
  expect(paths).toContain("/offline");
  expect(paths.filter((path) => !/^\/(_next\/static|icons|credits)\//.test(path)).sort()).toEqual(["/offline", "/saved-list"]);
  expect(await page.evaluate(async () => (await (await caches.match("/offline", { ignoreSearch: true }))!.text()).includes("Interstellar"))).toBe(false);

  await page.goto("/sign-in");
  await expect.poll(saved).not.toContain("/saved-list");
  await context.setOffline(true);
  await page.goto("/");
  await expect(page.getByText("Your list is not saved on this device yet")).toBeVisible();
});

test("the friends' page never starts a worker", async ({ page }) => {
  await page.goto("/s/sample-link-for-friends");
  await page.waitForLoadState("networkidle");
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
});

test("an empty list has something to say on every screen", async ({ page, context }) => {
  await ready(page);
  await page.goto("/offline");
  await page.evaluate(async () => {
    const cache = await caches.open("interval-list");
    const saved = await (await cache.match("/saved-list"))!.json();
    await cache.put("/saved-list", Response.json({ ...saved, titles: [] }));
  });
  await context.setOffline(true);
  for (const [path, words] of [["/", "Nothing to pick from yet"], ["/browse", /add/i], ["/both", /./], ["/finished", /./]] as const) {
    await page.goto(path);
    await expect(page.locator("main").getByText(words).first(), path).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), path).toBe(true);
    await page.screenshot({ path: `test-results/screens/${test.info().project.name}-empty${path.replace("/", "-")}.png` });
  }
});
