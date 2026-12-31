import { expect, test, type Browser, type Page } from "@playwright/test";
import { gaps, joinPhones, recorded, recordScreen, worst, zeroGap } from "./two-phones";

/** Nobody can hear or see a smaller difference between two films in two homes. */
const limitMs = 250;
const film = "/title/la-la-land/together";
const minute = 60_000;

type Phone = Awaited<ReturnType<typeof twoPhones>>[number];

async function twoPhones(browser: Browser, wrongBy: [number, number], delayMs = 0) {
  const room = String(Math.random());
  const phones = await Promise.all(wrongBy.map(async (ms) => {
    const context = await browser.newContext({ viewport: { width: 412, height: 892 }, serviceWorkers: "block" });
    await context.addCookies([{ name: "sample-room", value: room, url: "http://localhost:3100" }]);
    await recordScreen(context, ms);
    return { context, page: undefined as unknown as Page, cut: false };
  }));
  await joinPhones(phones);
  for (const phone of phones) phone.page = await phone.context.newPage();
  if (delayMs) {
    // The second one is on a slow network, where all of the delay is on the way back.
    const line = await phones[1].context.newCDPSession(phones[1].page);
    await line.send("Network.enable");
    await line.send("Network.emulateNetworkConditions", { offline: false, latency: delayMs, downloadThroughput: -1, uploadThroughput: -1 });
  }
  await Promise.all(phones.map(({ page }) => page.goto(film)));
  return phones;
}

const ready = ({ page }: Phone) => page.getByRole("button", { name: "I’m ready" }).last().click();
const says = ({ page }: Phone, words: string | RegExp, timeout = 5000) => expect(page.getByText(words)).toBeVisible({ timeout });
const stopTime = async ({ page }: Phone) => /\d:\d\d:\d\d/.exec((await page.getByText(/Pause your film at/).textContent())!)![0];

async function start(phones: Phone[]) {
  await Promise.all(phones.map((phone) => says(phone, "Get ready", 15_000)));
  await ready(phones[0]);
  await says(phones[1], "She’s ready");
  await ready(phones[1]);
  await Promise.all(phones.map((phone) => says(phone, "You’re in step", 10_000)));
}
const both = (phones: Phone[]) => Promise.all(phones.map(({ page }) => recorded(page)));
const seconds = (count: number) => new Promise((resolve) => setTimeout(resolve, count * 1000));

function report(what: string, value: string) {
  console.log(`IN STEP  ${what}: ${value}`);
  test.info().annotations.push({ type: what, description: value });
}

test.describe("two phones keep the same time", () => {
  // It takes the time it takes, and the width of the screen makes no difference.
  test.skip(({ viewport }) => viewport?.width !== 412);

  for (const [name, wrongBy] of [["fast", 2 * minute], ["slow", -2 * minute]] as const) {
    test(`with one clock two minutes ${name}, on a slow network`, async ({ browser }) => {
      const phones = await twoPhones(browser, [0, wrongBy], 150);
      await start(phones);
      await seconds(5);
      const [mine, theirs] = await both(phones);
      const zero = zeroGap(mine, theirs);
      const running = gaps(mine, theirs);
      report(`one clock two minutes ${name}`, `zero ${Math.round(zero)} ms apart, at most ${worst(running)} ms over ${running.length} seconds`);
      expect(running.length).toBeGreaterThan(3);
      expect(Math.max(zero, ...running)).toBeLessThan(limitMs);

      await phones[1].page.getByRole("button", { name: "Take an interval" }).click();
      await Promise.all(phones.map((phone) => says(phone, "Tea, snacks or a phone call")));
      const stops = await Promise.all(phones.map(stopTime));
      expect(stops[0]).toBe(stops[1]);
      // It shows for three seconds only, so both are watched from before the tap.
      const counting = Promise.all(phones.map((phone) => says(phone, "Fingers on play", 10_000)));
      await phones[0].page.getByRole("button", { name: "Start again together" }).click();
      await counting;
      await Promise.all(phones.map((phone) => says(phone, "You’re in step")));
      await seconds(2);
      const after = await both(phones);
      const again = gaps(after[0], after[1]).slice(-2);
      report(`one clock two minutes ${name}, after an interval`, `at most ${worst(again)} ms, both stopped at ${stops[0]}`);
      expect(worst(again)).toBeLessThan(limitMs);
    });
  }

  test("with no connection for 20 seconds", async ({ browser }) => {
    test.setTimeout(60_000);
    const phones = await twoPhones(browser, [0, 0]);
    await start(phones);
    await seconds(1);
    phones[1].cut = true;
    await phones[1].context.setOffline(true);
    const from = Date.now();
    await says(phones[1], /No connection. Your clock is still right/);
    await seconds(20 - (Date.now() - from) / 1000);
    const back = Date.now();
    phones[1].cut = false;
    await phones[1].context.setOffline(false);
    await seconds(4);
    const [mine, theirs] = await both(phones);
    const [during, after] = [gaps(mine, theirs, from, back), gaps(mine, theirs, back)];
    report("no connection for 20 seconds", `at most ${worst(during)} ms over ${during.length} seconds, and ${worst(after)} ms after`);
    expect(during.length).toBeGreaterThan(17);
    expect(worst([...during, ...after])).toBeLessThan(limitMs);
  });

  test("an interval taken while one has no connection", async ({ browser }) => {
    test.setTimeout(60_000);
    const phones = await twoPhones(browser, [0, 0]);
    await start(phones);
    phones[1].cut = true;
    await phones[1].context.setOffline(true);
    const from = Date.now();
    await seconds(3);
    await phones[0].page.getByRole("button", { name: "Take an interval" }).click();
    await says(phones[0], "Tea, snacks or a phone call");
    // It cannot know yet. A tap there says so, and changes nothing.
    await phones[1].page.getByRole("button", { name: "Take an interval" }).click();
    await says(phones[1], /You’re offline, so nothing was changed/);
    await seconds(20 - (Date.now() - from) / 1000);
    phones[1].cut = false;
    const back = Date.now();
    await phones[1].context.setOffline(false);
    await says(phones[1], /Pause your film at/);
    const took = Date.now() - back;
    const stops = await Promise.all(phones.map(stopTime));
    report("an interval missed for 20 seconds", `both stop at ${stops.join(" and ")}, ${took} ms after the connection came back`);
    expect(stops[0]).toBe(stops[1]);
  });

  test("a change is not missed when it comes while a phone is asking", async ({ browser }) => {
    const phones = await twoPhones(browser, [0, 0]);
    await start(phones);
    await phones[1].page.getByRole("button", { name: "Take an interval" }).click();
    await Promise.all(phones.map((phone) => says(phone, "Tea, snacks or a phone call")));
    // The next time the second one asks, it is told how things were, and only after they changed.
    let changed = () => {};
    const change = new Promise<void>((resolve) => { changed = resolve; });
    const asked = new Promise<void>((resolve) => {
      void phones[1].page.route("**/api/together", async (route) => {
        if (route.request().method() !== "GET") return route.fallback();
        const old = await route.fetch();
        resolve();
        await change;
        await route.fulfill({ response: old });
      }, { times: 1 });
    });
    await asked;
    const counting = says(phones[0], "Fingers on play");
    await phones[0].page.getByRole("button", { name: "Start again together" }).click();
    await counting;
    await seconds(0.5);
    changed();
    await says(phones[1], "Fingers on play", 2000);
  });

  test("with one screen locked", async ({ browser }) => {
    test.setTimeout(60_000);
    const phones = await twoPhones(browser, [0, 0]);
    await start(phones);
    const line = await phones[1].context.newCDPSession(phones[1].page);
    // Nothing runs on a locked phone, and its connection goes. Freezing the page is not enough here,
    // because a browser without a window goes on, so its scripts are stopped where they stand.
    phones[1].cut = true;
    await line.send("Debugger.enable");
    // It stops at the next thing it runs, which a busy computer can be late with.
    const stopped = new Promise((resolve) => line.once("Debugger.paused", resolve));
    await line.send("Debugger.pause");
    await stopped;
    const locked = Date.now();
    await seconds(12);
    phones[1].cut = false;
    // Noted first, because the phone goes on before the answer to this comes back.
    const opened = Date.now();
    await line.send("Debugger.resume");
    await seconds(3);
    const [mine, theirs] = await both(phones);
    const whileLocked = theirs.filter(({ at }) => at > locked + 300 && at < opened).length;
    expect(whileLocked, "nothing may run while it is locked, or this proves nothing").toBe(0);
    // The first thing it showed again, against what the other showed at that moment.
    const first = theirs.find(({ at }) => at >= opened)!;
    const right = mine.findLast(({ at }) => at <= first.at + 50)!;
    const after = gaps(mine, theirs, opened + 1000);
    report("screen locked for 12 seconds", `right ${first.at - opened} ms after unlocking (${first.time} and ${right.time}), then at most ${worst(after)} ms apart`);
    expect(first.time).toBe(right.time);
    expect(first.at - opened).toBeLessThan(1000);
    expect(worst(after)).toBeLessThan(limitMs);
  });
});
