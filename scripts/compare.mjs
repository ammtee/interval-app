/*
 * Puts our screens beside the approved ones: picture, mockup in real Coolvetica, ours.
 *   npm run dev:sample, then: node scripts/compare.mjs [name ...]
 * Files land in compare-output/.
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const out = path.resolve("compare-output");
mkdirSync(out, { recursive: true });

const shuffleTo = (name) => async (page) => {
  for (let i = 0; i < 80; i += 1) {
    if ((await page.locator("h1").textContent()) === name) return;
    await page.getByRole("button", { name: "Shuffle" }).click();
  }
  throw new Error(`Shuffle never reached ${name}`);
};

/** From What fits tonight, with any length, to one card in the pile. */
const swipeTo = (name) => async (page) => {
  await page.getByRole("group", { name: "We have" }).getByText("Any").click();
  await page.getByRole("button", { name: "8+" }).click();
  await page.getByRole("link", { name: "Swipe" }).click();
  await page.waitForURL(/swipe/);
  for (let i = 0; i < 20; i += 1) {
    if (await page.getByRole("heading", { name, exact: true }).isVisible()) return;
    const close = page.getByRole("button", { name: "Keep swiping" });
    if (await close.isVisible()) await close.click();
    await page.getByRole("button", { name: "Not tonight" }).click();
    await page.waitForTimeout(400);
  }
  throw new Error(`${name} is not in the pile`);
};

/** A second window of the same browser is the other person. */
const otherReady = async (page) => {
  const other = await page.context().newPage();
  await other.goto(page.url());
  await other.getByRole("button", { name: "I’m ready" }).last().click();
  await page.getByText("She’s ready").waitFor();
};

const startTogether = async (page) => {
  await otherReady(page);
  await page.getByRole("button", { name: "I’m ready" }).last().click();
  await page.getByText("Fingers on play").waitFor();
};

/** To 0:25:08, so the clock reads 0:25:10 or so in the picture. The film is 25 minutes further on. */
const reachTime = async (page) => {
  await page.route("**/api/together", async (route) => {
    const response = await route.fetch();
    const reply = await response.json();
    if (reply.session?.state === "playing" || reply.session?.positionMs > 0) reply.session.positionMs += 25 * 60_000;
    await route.fulfill({ response, json: reply });
  });
  await startTogether(page);
  await page.getByText("0:25:08").first().waitFor({ state: "attached", timeout: 20_000 });
};

const screens = {
  "01-home": { url: "/" },
  "01b-home-anime": { url: "/", act: shuffleTo("Your Lie in April") },
  "02-browse": { url: "/browse" },
  "02b-browse-scrolled-bar": {
    url: "/browse",
    act: async (page) => {
      await page.getByRole("button", { name: /Sorted by/ }).click();
      await page.mouse.move(200, 600);
      await page.mouse.wheel(0, 60);
    },
  },
  "04-both": { url: "/both" },
  "05-add": {
    url: "/add",
    act: async (page) => {
      await page.getByRole("searchbox").fill("The Me");
      await page.evaluate(() => document.activeElement?.blur());
    },
  },
  "06-finished": { url: "/finished" },
  "07-choose": { url: "/tonight" },
  "09-season-progress": { url: "/title/dark/season" },
  "08-swipe": { url: "/tonight", act: swipeTo("The Martian") },
  "08b-swipe-match": {
    url: "/tonight",
    act: async (page) => {
      await swipeTo("Klaus")(page);
      await page.getByRole("button", { name: "Yes", exact: true }).click();
    },
  },
  "10-together-ready": {
    url: "/title/la-la-land/together",
    act: otherReady,
  },
  "10b-together-countdown": { url: "/title/la-la-land/together", act: startTogether, settle: 200 },
  "10c-together-playing": { url: "/title/la-la-land/together", act: reachTime },
  "10d-together-interval": {
    url: "/title/la-la-land/together",
    act: async (page) => {
      await reachTime(page);
      await page.getByRole("button", { name: "Take an interval" }).click();
    },
  },
  "03-title": { url: "/title/whiplash" },
  "03b-title-matched": {
    url: "/title/whiplash",
    act: (page) => page.getByRole("button", { name: "You want this" }).click(),
  },
};

const wanted = process.argv.slice(2);
const names = Object.keys(screens).filter((name) => wanted.length === 0 || wanted.includes(name));
// Without the font, which may not be passed on, the mockups show the next one in line.
const fontFile = "public/fonts/coolvetica.woff2";
const font = existsSync(fontFile) ? readFileSync(fontFile).toString("base64") : "";
const dataUrl = (buffer) => `data:image/png;base64,${buffer.toString("base64")}`;

const browser = await chromium.launch();
await Promise.all(
  names.map(async (name) => {
    const context = await browser.newContext({
      viewport: { width: 412, height: 892 },
      deviceScaleFactor: 2,
    });
    // Watch together keeps each picture's session apart.
    await context.addCookies([{ name: "sample-room", value: name, url: base }]);
    const mockup = await context.newPage();
    await mockup.goto(pathToFileURL(path.resolve(`design/html/${name}.html`)).href);
    if (font) await mockup.addStyleTag({
      content: `@font-face{font-family:Coolvetica;font-weight:700;src:url(data:font/woff2;base64,${font})}`,
    });
    await mockup.evaluate(() => document.fonts.load("700 40px Coolvetica"));
    await mockup.evaluate(() => document.fonts.ready);
    const reference = await mockup.screenshot();

    const page = await context.newPage();
    await page.goto(base + screens[name].url, { waitUntil: "networkidle" });
    await page.addStyleTag({ content: "nextjs-portal{opacity:0}" });
    await page.evaluate(() => document.fonts.ready);
    await screens[name].act?.(page);
    await page.mouse.move(0, 0);
    await page.waitForTimeout(screens[name].settle ?? 1200);
    const ours = await page.screenshot({ path: path.join(out, `${name}-ours.png`) });

    const sheet = await context.newPage();
    await sheet.setViewportSize({ width: 1256, height: 892 });
    const pictures = [readFileSync(`design/screens/${name}.png`), reference, ours];
    await sheet.setContent(
      `<body style="margin:0;display:flex;gap:10px;background:#fff">${pictures
        .map((picture) => `<img width="412" height="892" src="${dataUrl(picture)}">`)
        .join("")}`,
    );
    await sheet.screenshot({ path: path.join(out, `${name}.png`) });
    await context.close();
    console.log(name);
  }),
);
await browser.close();
