export const longest =
  "/title/didnt-i-say-to-make-my-abilities-average-in-the-next-life";

/** Every address, in every state that can be opened directly. */
import type { Page } from "@playwright/test";

/** Opens a page and waits for the page itself, not the shapes that hold its place. */
export async function open(page: Page, url: string) {
  await page.goto(url);
  await page.evaluate(() => document.fonts.ready);
  await page.locator("main:not([aria-busy]):visible").first().waitFor();
}

export const pages = ["/", "/browse", "/title/whiplash", longest, "/title/stardew-valley", "/title/her", "/add", "/add/by-hand", "/title/whiplash/edit", "/both", "/finished", "/tonight", "/title/dark", "/title/dark/season", "/swipe", "/title/la-la-land/together", longest + "/together", "/search", "/settings", "/all?kind=movie&genre=Sci-fi", "/review", "/import", "/sign-in", "/sign-in?problem=1", "/credits", "/offline", "/s/sample-link-for-friends", "/s/turned-off", "/invite", "/invite?problem=ended", "/invite?problem=address", "/review/receive-live", "/nothing-here"];
