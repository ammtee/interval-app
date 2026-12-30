import { expect, test, type Page } from "@playwright/test";
import { sampleTitles } from "../src/lib/sample/titles";

const longest =
  "/title/didnt-i-say-to-make-my-abilities-average-in-the-next-life";
const pages = ["/", "/browse", "/title/whiplash", longest, "/title/stardew-valley", "/title/her", "/add", "/add/by-hand", "/title/whiplash/edit", "/both", "/finished", "/tonight", "/title/dark", "/title/dark/season", "/swipe", "/title/la-la-land/together", longest + "/together", "/search", "/settings", "/all?kind=movie&genre=Sci-fi", "/review", "/import", "/sign-in", "/sign-in?problem=1", "/review/settings", "/s/sample-link-for-friends", "/s/turned-off", "/invite", "/invite?problem=ended", "/invite?problem=address", "/review/receive-live", "/review/empty-browse", "/review/offline-change", "/nothing-here"];

async function open(page: Page, url: string) {
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
}

for (const url of pages) {
  test(`${url} fits the screen and the finger`, async ({ page }, testInfo) => {
    await open(page, url);
    const problems = await page.evaluate(() => {
      const found: string[] = [];
      const root = document.documentElement;
      if (root.scrollWidth > root.clientWidth) found.push("the page scrolls sideways");
      for (const element of document.querySelectorAll<HTMLElement>("a, button")) {
        const box = element.getBoundingClientRect();
        if (box.width === 0) continue;
        // Small words carry a larger invisible area for the finger.
        const area = getComputedStyle(element, "::before");
        const has = area.content !== "none" && area.position === "absolute";
        const width = has ? parseFloat(area.width) : box.width;
        const height = has ? parseFloat(area.height) : box.height;
        if (width < 44 || height < 44) {
          found.push(`${element.ariaLabel ?? element.textContent}: ${width} x ${height}`);
        }
      }
      return found;
    });
    expect(problems).toEqual([]);
    await page.screenshot({
      path: `test-results/screens/${testInfo.project.name}${url.replaceAll(/[^\w-]/g, "-").slice(0, 40)}.png`,
    });
  });
}

test("no title is cut off or takes more than three lines", async ({ page }) => {
  await open(page, "/title/whiplash");
  const back = page.getByRole("link", { name: "Back" });
  for (const title of sampleTitles.filter((item) => item.title.length > 12)) {
    await page.goto(`/title/${title.id}`);
    await expect(back).toBeVisible();
    const heading = page.getByRole("heading", { level: 1 });
    const { lines, over } = await heading.evaluate((element) => ({
      lines: Math.round(element.clientHeight / parseFloat(getComputedStyle(element).lineHeight)),
      over: element.scrollWidth - element.clientWidth,
    }));
    expect(lines, title.title).toBeLessThanOrEqual(3);
    expect(over, title.title).toBeLessThanOrEqual(0);
  }
});

test("blank posters hold their title", async ({ page }) => {
  await open(page, "/browse");
  for (const tab of ["Movies", "Seasons", "Games"]) {
    await page.getByRole("button", { name: tab }).click();
    const over = await page.locator("li span[aria-hidden]").evaluateAll((panels) =>
      panels
        .filter((panel) => panel.scrollHeight > panel.clientHeight || panel.scrollWidth > panel.clientWidth)
        .map((panel) => panel.textContent),
    );
    expect(over).toEqual([]);
  }
});

test("shuffle changes the pick, and Watch tonight opens it", async ({ page }) => {
  await open(page, "/");
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText("Interstellar");
  await page.getByRole("button", { name: "Shuffle" }).click();
  await expect(heading).not.toHaveText("Interstellar");
  const name = await heading.textContent();
  await page.getByRole("link", { name: /tonight/ }).first().click();
  await expect(page).toHaveURL(/\/title\//);
  await expect(page.getByRole("heading", { level: 1 }).filter({ visible: true })).toHaveText(name!);
});

test("filters and sorting change the shelves", async ({ page }) => {
  await open(page, "/browse");
  const romance = page.getByRole("region", { name: "Romance" }).getByRole("listitem");
  await expect(romance).toHaveCount(11);
  await page.getByRole("button", { name: "Bollywood" }).click();
  await expect(romance).toHaveCount(3);
  await page.getByRole("button", { name: "All", exact: true }).click();
  await page.getByRole("button", { name: /Sorted by/ }).click();
  const family = page.getByRole("region", { name: "Family & animation" }).getByRole("listitem");
  await expect(family.nth(1)).toContainText("Leap!");
  await page.getByRole("button", { name: "Games" }).click();
  await expect(page.getByRole("button", { name: /Sorted by/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Bollywood" })).toHaveCount(0);
});

test("your bar makes a match, and Home counts it", async ({ page }) => {
  await open(page, "/title/whiplash");
  await expect(page.getByText("She wants this")).toBeVisible();
  const bar = page.getByRole("button", { name: "You want this" });
  await bar.focus();
  await page.keyboard.press("Space");
  await expect(bar).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("You both want this")).toBeVisible();
  await expect(page.getByText("Moved to the top of your list")).toBeVisible();
  await page.getByRole("link", { name: "Back" }).click();
  await page.getByRole("link", { name: "Home" }).click();
  await expect(page.getByRole("heading", { name: "13 you both want" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 }).filter({ visible: true })).toHaveText("Whiplash");
});

test("marking watched can be undone", async ({ page }) => {
  await open(page, "/title/whiplash");
  await page.getByRole("button", { name: "Mark watched" }).click();
  await expect(page.getByText("You both watched this")).toBeVisible();
  await page.getByRole("button", { name: "Put it back on your list" }).click();
  await expect(page.getByRole("button", { name: "Mark watched" })).toBeVisible();
});

test("a note can be edited or left alone", async ({ page }) => {
  await open(page, "/title/whiplash");
  await page.getByRole("button", { name: "Edit note" }).click();
  const field = page.getByLabel("Your note");
  await expect(field).toBeFocused();
  await field.fill("Not this one");
  await page.keyboard.press("Escape");
  await expect(page.getByText("Watch with the good speakers")).toBeVisible();
  await expect(page.getByRole("button", { name: "Edit note" })).toBeFocused();
  await page.getByRole("button", { name: "Edit note" }).click();
  await field.fill("With popcorn");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.getByText("With popcorn")).toBeVisible();
});

for (const way of ["button", "gesture"]) {
  test(`back by ${way} returns to the same place`, async ({ page }) => {
    await open(page, "/browse");
    const shelf = page.getByRole("region", { name: "Family & animation" });
    const row = shelf.getByRole("list");
    await shelf.scrollIntoViewIfNeeded();
    await row.evaluate((element) => element.scrollTo({ left: 300 }));
    await page.waitForTimeout(400);
    const before = await page.evaluate(() => scrollY);
    const sideways = await row.evaluate((element) => element.scrollLeft);
    expect(before).toBeGreaterThan(0);
    await shelf.getByRole("link", { name: /Leap!/ }).evaluate((link: HTMLElement) => link.click());
    await expect(page).toHaveURL(/leap/);
    await expect(page.getByRole("link", { name: "Back" })).toBeInViewport();
    if (way === "button") await page.getByRole("link", { name: "Back" }).click();
    else await page.goBack();
    await expect(page).toHaveURL(/browse/);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(before, -1);
    expect(await row.evaluate((element) => element.scrollLeft)).toBeCloseTo(sideways, -1);
  });
}

test("the bar shrinks on the way down and returns on the way up", async ({ page }) => {
  await open(page, "/browse");
  const bar = page.getByRole("navigation", { name: "Main" });
  await expect(bar).toHaveCSS("height", "64px");
  await page.mouse.move(150, 400);
  await page.mouse.wheel(0, 300);
  await expect(bar).toHaveCSS("height", "54px");
  await expect(bar.getByText("Browse")).toHaveCount(0);
  await expect(bar.getByRole("link", { name: "Browse" })).toHaveAttribute("aria-current", "page");
  await page.mouse.wheel(0, -100);
  await expect(bar).toHaveCSS("height", "64px");
});

test("reduced motion only fades", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, "/title/whiplash");
  const fill = page.getByRole("button", { name: "You want this" }).locator("span span");
  await expect(fill).toHaveCSS("transition-property", "opacity");
  await expect(fill).toHaveCSS("transition-duration", "0.12s");
});

test("an unknown title says so", async ({ page }) => {
  await open(page, "/title/not-a-title");
  await expect(page.getByRole("heading", { name: "This title is not on your list" })).toBeVisible();
});

test("the two buttons stay on one line, inside the margins", async ({ page }) => {
  await open(page, "/title/whiplash");
  const together = page.getByRole("link", { name: "Watch together" });
  const margin = await page.evaluate(() => innerWidth - 20);
  const watched = (await page.getByRole("button", { name: "Mark watched" }).boundingBox())!;
  expect(watched.x + watched.width).toBeLessThanOrEqual(margin + 0.5);
  const text = await together.evaluate((link) => {
    const range = document.createRange();
    range.selectNodeContents(link);
    const words = range.getBoundingClientRect();
    const box = link.getBoundingClientRect();
    return { lines: range.getClientRects().length, room: box.width - words.width };
  });
  expect(text.lines).toBe(1);
  expect(text.room).toBeGreaterThan(16);
});

test("the three choices on wanted by both split the list", async ({ page }) => {
  await open(page, "/both");
  const rows = page.getByRole("listitem");
  await expect(rows).toHaveCount(12);
  await page.getByRole("button", { name: "You", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Only you want");
  await page.getByRole("button", { name: "Her", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Only she wants");
});

test("one tap adds a title, and its details can be changed", async ({ page }) => {
  await open(page, "/add");
  await page.getByRole("searchbox").fill("the me");
  await page.getByRole("button", { name: "Add The Meg" }).click();
  await page.getByRole("link", { name: /Change the details of The Meg/ }).click();
  await page.getByRole("button", { name: "Horror" }).click();
  await expect(page.getByRole("button", { name: "Scary" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(/\/add$/);
  await expect(page.getByText("Added to Hollywood, Horror")).toBeVisible();
});

test("adding by hand asks for what is missing and warns about a duplicate", async ({ page }) => {
  await open(page, "/add/by-hand?title=Jersey");
  await expect(page.getByText(/You already have/)).toContainText("finished");
  await page.getByRole("button", { name: "Add it anyway" }).click();
  await expect(page.getByText("Choose a region")).toBeInViewport();
  await page.getByLabel("Name").fill("A film of ours");
  await page.getByRole("button", { name: "Bollywood" }).click();
  await page.getByRole("button", { name: "Drama" }).click();
  await page.getByRole("button", { name: "Add to list" }).click();
  await expect(page.getByRole("heading", { level: 1 }).filter({ visible: true })).toHaveText("A film of ours");
});

test("finishing a title moves it to Finished, and it can come back", async ({ page }) => {
  await open(page, "/finished");
  const rows = page.getByRole("listitem").filter({ visible: true });
  await expect(page.getByText("5 since November")).toBeVisible();
  await page.getByRole("link", { name: /Jersey/ }).click();
  await page.getByRole("button", { name: "Put it back on your list" }).click();
  await page.getByRole("link", { name: "Back" }).click();
  await expect(page.getByText("4 since November")).toBeVisible();
  await expect(rows.filter({ hasText: "Jersey" })).toHaveCount(0);
});

test("what fits tonight follows every choice, and picks one", async ({ page }) => {
  await open(page, "/tonight");
  const posters = page.getByRole("listitem");
  await expect(page.getByRole("heading", { name: "8 titles fit" })).toBeVisible();
  await page.getByRole("switch").click();
  await expect(page.getByRole("heading", { name: "6 titles fit" })).toBeVisible();
  await page.getByRole("button", { name: "8+" }).click();
  await page.getByRole("button", { name: "Cosy" }).click();
  await expect(page.getByRole("heading", { name: "1 title fits" })).toBeVisible();
  await page.getByRole("button", { name: "Pick one for us" }).click();
  await expect(page.getByRole("heading", { name: "Klaus" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Watch tonight" })).toHaveAttribute("href", "/title/klaus");
  await page.getByRole("button", { name: "30 min" }).click();
  await expect(posters).toHaveCount(0);
  await page.getByRole("button", { name: "Clear the choices" }).click();
  await expect(posters).not.toHaveCount(0);
});

test("a pick is brought into view, and the page stays where it is sideways", async ({ page }) => {
  await open(page, "/tonight");
  await page.getByRole("button", { name: "Pick one for us" }).click();
  for (let i = 0; i < 3; i++) {
    const name = await page.getByRole("heading", { level: 2 }).last().textContent();
    const poster = page.getByRole("listitem").filter({ hasText: name! });
    await expect(poster).toBeInViewport({ ratio: 0.99 });
    const gap = async () => {
      const [box, button] = await Promise.all([
        poster.boundingBox(),
        page.getByRole("link", { name: "Watch tonight" }).boundingBox(),
      ]);
      return button!.y - (box!.y + box!.height);
    };
    await expect.poll(gap).toBeGreaterThanOrEqual(0);
    expect(await page.evaluate(() => window.scrollX)).toBe(0);
    await page.getByRole("button", { name: "Pick again" }).click();
  }
});

test("episodes move both of you, or only you, to the end of the series", async ({ page }) => {
  await open(page, "/title/dark");
  await page.getByRole("link", { name: /Episodes/ }).click();
  await expect(page.getByText("She’s 1 episode behind")).toBeVisible();
  await page.getByRole("button", { name: "We watched episode 5" }).click();
  await expect(page.getByText("You’re both at episode 5")).toBeVisible();
  await page.getByRole("button", { name: /Only me/ }).click();
  await expect(page.getByText("She’s 1 episode behind")).toBeVisible();
  await page.getByRole("button", { name: "Both watched up to episode 10" }).click();
  await page.getByRole("button", { name: "Start season 2" }).click();
  await page.getByRole("button", { name: "Season 3" }).click();
  await page.getByRole("button", { name: "Both watched up to episode 8" }).click();
  await page.getByRole("button", { name: "Mark as finished" }).click();
  await expect(page.getByText("You both watched this")).toBeVisible();
});

test("sign-in works by keyboard, and says when it failed", async ({ page }) => {
  await open(page, "/sign-in?problem=1");
  await expect(page.getByText("Google did not sign you in")).toBeVisible();
  await page.keyboard.press("Tab");
  const button = page.getByRole("button", { name: "Continue with Google" });
  await expect(button).toBeFocused();
  // On sample titles it goes straight in.
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/");
});
