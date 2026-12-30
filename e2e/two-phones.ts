import type { BrowserContext, Page } from "@playwright/test";

/*
 * Two phones in one test. Each has its own clock and connection, but both run on this computer, so
 * the moment something appears on one can be compared exactly with the other.
 */

/** What a phone showed, and the true time at which it began to. */
type Shown = { at: number; heading: string; time: string };
type Recorded = Window & { shown: Shown[]; hear?: (data: unknown) => void; post?: (data: unknown) => void };

/** Runs before the app. Makes the phone's clock wrong, and writes down every change of the screen. */
export async function recordScreen(context: BrowserContext, wrongByMs: number) {
  await context.addInitScript((wrongBy) => {
    const truth = Date.now.bind(Date);
    const RealDate = Date;
    // Both ways of asking: Date.now() and new Date().
    window.Date = new Proxy(RealDate, {
      construct: (target, args) => Reflect.construct(target, args.length ? args : [truth() + wrongBy]),
      get: (target, key) => (key === "now" ? () => truth() + wrongBy : Reflect.get(target, key)),
    });
    const shown: Shown[] = [];
    (window as unknown as Recorded).shown = shown;
    new MutationObserver(() => {
      const heading = document.querySelector("main [aria-live=polite] p")?.textContent ?? "";
      const running = heading === "Fingers on play" ? "[aria-live=assertive]" : "[role=timer]";
      // The clock is there twice, once for screen readers.
      const time = (document.querySelector(running)?.textContent ?? "").slice(0, 7);
      const last = shown.at(-1);
      if (last?.heading !== heading || last.time !== time) shown.push({ at: truth(), heading, time });
    }).observe(document, { subtree: true, childList: true, characterData: true });
  }, wrongByMs);
}

export const recorded = (page: Page) => page.evaluate(() => (window as unknown as Recorded).shown);

/** Lets sample phones in separate browsers hear each other, unless one has no connection. */
export async function joinPhones(phones: { context: BrowserContext; page?: Page; cut: boolean }[]) {
  for (const phone of phones) {
    await phone.context.exposeFunction("post", (data: unknown) => {
      if (phone.cut) return;
      for (const other of phones) {
        if (other === phone || other.cut) continue;
        void other.page?.evaluate((said) => (window as unknown as Recorded).hear?.(said), data).catch(() => {});
      }
    });
    await phone.context.addInitScript(() => {
      window.BroadcastChannel = class {
        onmessage: ((event: { data: unknown }) => void) | null = null;
        constructor() {
          (window as unknown as Recorded).hear = (data) => this.onmessage?.({ data });
        }
        postMessage(data: unknown) {
          (window as unknown as Recorded).post?.(data);
        }
        close() {}
      } as unknown as typeof BroadcastChannel;
    });
  }
}

const same = (shown: Shown[], heading: string, time?: string) =>
  shown.find((item) => item.heading === heading && (time === undefined || item.time === time))?.at;

/** How far apart the two were, in milliseconds, each time the number on the clock changed. */
export function gaps(mine: Shown[], theirs: Shown[], from = 0, to = Infinity) {
  const running = "You’re in step";
  return mine
    .filter(({ heading, at }) => heading === running && at >= from && at <= to)
    .flatMap(({ at, time }) => {
      // The nearest one, because a time can show again after an interval.
      const other = theirs.filter((item) => item.heading === running && item.time === time)
        .sort((a, b) => Math.abs(a.at - at) - Math.abs(b.at - at))[0];
      return other ? [Math.abs(other.at - at)] : [];
    });
}

/** How far apart they reached zero the first time. */
export function zeroGap(mine: Shown[], theirs: Shown[]): number {
  const [a, b] = [mine, theirs].map((shown) => same(shown, "You’re in step"));
  return a && b ? Math.abs(a - b) : NaN;
}

export const worst = (values: number[]) => Math.round(Math.max(...values));
