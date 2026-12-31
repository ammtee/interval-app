/*
 * How fast the app is on a mid-range phone: npm run speed
 * Only some pages, without the movement: npm run speed -- /browse /sign-in
 * Lighthouse three times per page, then the frames while scrolling, opening a poster and swiping
 * with the processor slowed four times. Sample titles, made up to 340, with drawn artwork.
 * Real posters come from TMDB over the network, so they are not part of these numbers.
 * Runs go one after another, because two at once would slow each other down.
 */
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { launch } from "chrome-launcher";
import lighthouse from "lighthouse";

const port = 3200;
const base = `http://localhost:${port}`;
const asked = process.argv.slice(2);
const pages = asked.length > 0 ? asked : ["/", "/browse", "/title/whiplash", "/s/sample-link-for-friends", "/sign-in"];
const runs = 3;
const middle = (values) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];

const next = "node_modules/next/dist/bin/next";
const env = { ...process.env, INTERVAL_SAMPLE: "1", INTERVAL_SAMPLE_MANY: "1" };
if (spawnSync(process.execPath, [next, "build"], { stdio: ["ignore", "ignore", "inherit"], env }).status !== 0) process.exit(1);
const server = spawn(process.execPath, [next, "start", "-p", `${port}`], { stdio: "ignore", env });
const answers = async () => (await fetch(`${base}/sign-in`).catch(() => null))?.ok;
for (let tries = 0; !(await answers()); tries += 1) {
  if (tries > 60) throw new Error("The app did not start. Is something else on that port?");
  await new Promise((resolve) => setTimeout(resolve, 500));
}

async function lighthousePages() {
  const chrome = await launch({ chromePath: chromium.executablePath(), chromeFlags: ["--headless=new"] });
  const rows = [];
  for (const page of pages) {
    const reports = [];
    for (let run = 0; run < runs; run += 1) {
      const result = await lighthouse(base + page, { port: chrome.port, output: "json", logLevel: "silent" });
      reports.push(result.lhr);
    }
    const score = (name) => Math.round(middle(reports.map((report) => report.categories[name].score)) * 100);
    const number = (name) => Math.round(middle(reports.map((report) => report.audits[name].numericValue)));
    rows.push({
      page,
      performance: score("performance"),
      accessibility: score("accessibility"),
      "best practice": score("best-practices"),
      "first paint ms": number("first-contentful-paint"),
      "main picture ms": number("largest-contentful-paint"),
      "blocked ms": number("total-blocking-time"),
      shift: middle(reports.map((report) => report.audits["cumulative-layout-shift"].numericValue)).toFixed(3),
      KB: Math.round(number("total-byte-weight") / 1024),
    });
    mkdirSync("test-results/speed", { recursive: true });
    writeFileSync(`test-results/speed/${page.replaceAll(/\W+/g, "-")}.json`, JSON.stringify(reports.at(-1)));
  }
  chrome.kill();
  return rows;
}

/** The time between frames while something happens. A phone at 60 a second has 16.7 ms for each. */
async function frames(page, doing) {
  await page.evaluate(() => {
    window.gaps = [];
    let last = performance.now();
    const step = (now) => {
      window.gaps.push(now - last);
      last = now;
      window.watching = requestAnimationFrame(step);
    };
    window.watching = requestAnimationFrame(step);
  });
  await doing();
  const gaps = await page.evaluate(() => {
    cancelAnimationFrame(window.watching);
    return window.gaps.slice(1);
  });
  const slow = gaps.filter((gap) => gap > 25).length;
  return { frames: gaps.length, "middle ms": middle(gaps).toFixed(1), "worst ms": Math.max(...gaps).toFixed(0), "late frames": `${Math.round((slow / gaps.length) * 100)}%` };
}

async function movement() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 412, height: 892 }, deviceScaleFactor: 2.6, hasTouch: true, isMobile: true });
  const phone = await page.context().newCDPSession(page);
  const slowly = () => phone.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const drag = async (x, y, by) => {
    await phone.send("Input.synthesizeScrollGesture", { x, y, yDistance: by, speed: 1600, gestureSourceType: "touch" });
  };
  const rows = [];

  await page.goto(`${base}/browse`, { waitUntil: "networkidle" });
  await slowly();
  rows.push({ moment: "Scrolling Browse", ...(await frames(page, async () => { for (let i = 0; i < 4; i += 1) await drag(200, 600, -900); })) });

  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(500);
  rows.push({
    moment: "Opening a poster",
    ...(await frames(page, async () => {
      await page.locator("main li a").first().click();
      await page.waitForURL(/title/);
      await page.waitForTimeout(700);
    })),
  });

  await page.goto(`${base}/swipe`, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /^Start with/ }).click();
  const yes = page.getByRole("button", { name: "Not tonight" });
  await yes.waitFor();
  await slowly();
  rows.push({ moment: "Swiping three cards", ...(await frames(page, async () => { for (let i = 0; i < 3; i += 1) { await yes.click(); await page.waitForTimeout(400); } })) });
  await browser.close();
  return rows;
}

try {
  console.table(await lighthousePages());
  if (asked.length === 0) console.table(await movement());
} finally {
  server.kill();
}
