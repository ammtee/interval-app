"use client";

import { spring } from "motion/react";
import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

/*
 * Tap a poster and it grows into the title page. Go back and it returns to its place.
 *
 * Next.js swaps the two pages in one step, and its own page transitions do not run when the phone
 * goes back. So one layer above both pages carries the poster across. The browser runs the spring
 * itself, which keeps it smooth while the new page is being built.
 */

const grow = { stiffness: 320, damping: 34 };
const textDelayMs = 60;
const fadeMs = 120;
/** How long to wait for the other page before giving up and simply showing it. */
const patienceMs = 3000;

type Box = { x: number; y: number; scale: number };

type Flight = {
  id: string;
  /** The poster in the list. It is hidden while its copy is in the air. */
  slot: HTMLElement | null;
  /** 0 is the poster in the list, 1 is the title page. */
  from: number;
  to: number;
  box: Box;
  /** How far the title page was scrolled when it was left. */
  scrolled: number;
  running: Animation[];
  arrived: boolean;
  words: Promise<unknown>;
};

type TitleOnScreen = { id: string; main: HTMLElement };

type Parts = Record<"layer" | "tint" | "poster" | "image" | "cover" | "frame" | "words", HTMLElement>;

const mix = (from: number, to: number, at: number) => from + (to - from) * at;
const part = (at: number, start: number, end: number) =>
  Math.min(1, Math.max(0, (at - start) / (end - start)));
const isStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function createStage() {
  let parts: Parts | null = null;
  let flight: Flight | null = null;
  /** The title page on screen. */
  let page: TitleOnScreen | null = null;
  /** The one before, and when it went. Going back can remove the page before we hear of it. */
  let left: { page: TitleOnScreen; at: number } | null = null;
  let scrolledTo = 0;
  let waiting: (() => void)[] = [];
  /** Titles that were opened from a poster, and which one. */
  const slots = new Map<string, HTMLElement>();
  let watch = 0;

  /** Where the artwork sits on the title page. It matches `Art` there, crop included. */
  function fullBox({ frame, poster }: Parts, scrolled: number): Box {
    const width = frame.offsetWidth;
    const height = frame.offsetHeight;
    const posterWidth = Math.max(width, (height * 2) / 3);
    poster.style.width = `${posterWidth}px`;
    return {
      x: (width - posterWidth) / 2,
      y: (height - posterWidth * 1.5) * 0.3 - scrolled,
      scale: 1,
    };
  }

  function slotBox({ poster }: Parts, slot: HTMLElement): Box {
    const { left, top, width } = slot.getBoundingClientRect();
    return { x: left, y: top, scale: width / parseFloat(poster.style.width) };
  }

  /** What to carry: the art, or an empty panel when there is none. */
  function load({ layer, image, poster }: Parts, source: HTMLElement, tint: string) {
    const art = source.querySelector("img");
    const picture = image as HTMLImageElement;
    picture.hidden = !art;
    if (art) picture.src = art.currentSrc || art.src;
    layer.style.setProperty("--tint", tint);
    poster.style.borderRadius = "0";
  }

  function show(parts: Parts, at: number, full: Box, slot: Box) {
    const cover = `translateY(${full.y - fullBox(parts, 0).y}px)`;
    return {
      poster: {
        transform: `translate(${mix(slot.x, full.x, at)}px, ${mix(slot.y, full.y, at)}px) scale(${mix(slot.scale, full.scale, at)})`,
      },
      tint: { opacity: part(at, 0, 0.6) },
      cover: { opacity: part(at, 0.3, 1), transform: cover },
    };
  }

  /** Moves everything between two points on the spring. */
  function fly(current: Flight, stage: Parts) {
    const full = fullBox(stage, current.scrolled);
    const curve = spring({ keyframes: [0, 1], ...grow });
    const [, duration, easing] = /^(\d+)ms (.*)$/.exec(curve.toString())!;
    // The parts change at different moments, so the path is written out in small steps.
    const steps = Array.from({ length: 21 }, (_, index) =>
      show(stage, mix(current.from, current.to, index / 20), full, current.box),
    );
    const timing = { duration: Number(duration), easing, fill: "both" as const };
    current.running = [
      stage.poster.animate(steps.map((step) => step.poster), timing),
      stage.tint.animate(steps.map((step) => step.tint), timing),
      stage.cover.animate(steps.map((step) => step.cover), timing),
    ];
    return current.running[0].finished;
  }

  function progress({ running, from, to }: Flight): number {
    const at = running[0]?.effect?.getComputedTiming().progress;
    return typeof at === "number" ? mix(from, to, at) : to;
  }

  /** Puts everything back as it was, at once. */
  function land() {
    cancelAnimationFrame(watch);
    if (!flight || !parts) return;
    const told = waiting;
    waiting = [];
    for (const animation of flight.running) animation.cancel();
    if (flight.slot) flight.slot.style.opacity = "";
    if (page) delete page.main.dataset.arriving;
    parts.words.replaceChildren();
    parts.layer.hidden = true;
    (parts.image as HTMLImageElement).removeAttribute("src");
    flight = null;
    for (const tell of told) tell();
  }

  /** Settles once no poster is in the air. */
  function landed(): Promise<void> {
    return flight ? new Promise((resolve) => waiting.push(resolve)) : Promise.resolve();
  }

  /** The poster has words and the page's picture may not, so one fades into the other. */
  function clearWords(art: HTMLImageElement, carried: string) {
    const name = (address: string) => address.slice(address.lastIndexOf("/") + 1);
    if (!carried || name(carried) === name(art.currentSrc || art.src)) return;
    const frame = art.closest<HTMLElement>("[data-art]")!;
    frame.style.background = `50% 30% / cover url("${carried}")`;
    const show = () => (frame.style.background = "");
    art.animate([{ opacity: 0 }, { opacity: 1 }], { duration: fadeMs * 2, easing: "ease-out" }).finished.then(show, show);
  }

  function finishArriving(current: Flight) {
    if (flight !== current || !current.arrived || current.to !== 1) return;
    const art = page?.main.querySelector<HTMLImageElement>("[data-art] img");
    // Hold the small copy until the large picture can be drawn, so there is no flash.
    const drawn = art ? art.decode().catch(() => undefined) : Promise.resolve();
    void Promise.all([drawn, current.words]).then(() => {
      if (flight !== current) return;
      if (art && parts) clearWords(art, (parts.image as HTMLImageElement).src);
      land();
    });
  }

  /** A poster was tapped. */
  function leave(id: string, slot: HTMLElement) {
    land();
    slots.set(id, slot);
    if (!parts || isStill()) return;
    const stage = parts;
    stage.layer.hidden = false;
    load(stage, slot, slot.dataset.tint || "var(--color-ground)");
    fullBox(stage, 0);
    const box = slotBox(stage, slot);
    const radius = parseFloat(getComputedStyle(slot).borderTopLeftRadius) || 0;
    stage.poster.style.borderRadius = `${radius / box.scale}px`;
    slot.style.opacity = "0";
    const current: Flight = {
      id,
      slot,
      from: 0,
      to: 1,
      box,
      scrolled: 0,
      running: [],
      arrived: false,
      words: Promise.resolve(),
    };
    flight = current;
    void fly(current, stage).then(
      () => finishArriving(current),
      () => undefined,
    );
    setTimeout(() => {
      if (flight === current && current.to === 1) land();
    }, patienceMs);
  }

  /** The title page is on screen, under the poster that is still growing. */
  function arrive(id: string, main: HTMLElement) {
    page = { id, main };
    scrolledTo = scrollY;
    if (isStill()) {
      main.animate([{ opacity: 0 }, { opacity: 1 }], fadeMs);
    } else if (flight?.id === id && flight.to === 1) {
      const current = flight;
      current.arrived = true;
      main.dataset.arriving = "";
      const since = Number(current.running[0]?.currentTime ?? 0);
      const words = main.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: fadeMs * 2,
        delay: Math.max(0, textDelayMs - since),
        easing: "ease-out",
        fill: "backwards",
      });
      current.words = words.finished.catch(() => undefined);
      if (current.running[0]?.playState === "finished") finishArriving(current);
    }
    return () => {
      delete main.dataset.arriving;
      if (page?.main !== main) return;
      left = { page, at: performance.now() };
      page = null;
    };
  }

  /** Copies the words of the title page, so they can fade while the page itself is gone. */
  function keepWords({ words }: Parts, main: HTMLElement, scrolled: number, opacity: string) {
    const copy = main.cloneNode(true) as HTMLElement;
    copy.querySelector("[data-art]")?.remove();
    copy.dataset.arriving = "";
    copy.style.display = "";
    copy.style.transform = `translateY(${-scrolled}px)`;
    for (const element of copy.querySelectorAll("[id]")) element.removeAttribute("id");
    words.replaceChildren(copy);
    words.animate([{ opacity }, { opacity: 0 }], { duration: fadeMs, fill: "forwards" });
  }

  /** The phone, the browser or our own button went back. */
  function goBack(event: PopStateEvent) {
    const leaving = page ?? (left && left.at >= event.timeStamp ? left.page : null);
    if (!leaving || !parts || location.pathname.startsWith("/title/")) return land();
    const { id, main } = leaving;
    // Some browsers draw their own movement for the back gesture. Two would fight.
    if (!slots.has(id) || event.hasUAVisualTransition) return land();

    const stage = parts;
    const scrolled = Math.min(scrolledTo, 2 * innerHeight);
    const opacity = getComputedStyle(main).opacity;
    const interrupted = flight?.id === id ? flight : null;
    const at = interrupted ? progress(interrupted) : 1;

    if (interrupted) {
      for (const animation of interrupted.running) animation.pause();
      delete main.dataset.arriving;
    } else {
      land();
      stage.layer.hidden = false;
      const art = main.querySelector<HTMLElement>("[data-art]");
      load(stage, art ?? main, getComputedStyle(main).getPropertyValue("--tint"));
      const full = fullBox(stage, scrolled);
      const rest = show(stage, 1, full, full);
      stage.poster.style.transform = rest.poster.transform;
      stage.cover.style.transform = rest.cover.transform;
    }
    keepWords(stage, main, scrolled, opacity);

    const current: Flight = {
      id,
      slot: null,
      from: at,
      to: 0,
      box: { x: 0, y: 0, scale: 1 },
      scrolled,
      running: interrupted?.running ?? [],
      arrived: true,
      words: Promise.resolve(),
    };
    if (interrupted?.slot) interrupted.slot.style.opacity = "";
    flight = current;
    waitForPlace(current, stage);
  }

  /** Waits for the list to be back at its old scroll position, then flies there. */
  function waitForPlace(current: Flight, stage: Parts) {
    const started = performance.now();
    let last = "";
    let without = 0;
    const look = () => {
      if (flight !== current) return;
      const slot = findSlot(current.id);
      const rect = slot?.getBoundingClientRect();
      const now = rect ? `${rect.left} ${rect.top}` : "";
      if (slot && rect && now === last) {
        const seen =
          rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth;
        return seen && !isStill() ? dropInto(current, stage, slot) : fade(current, stage);
      }
      last = now;
      if (!slot && page === null) without += 1;
      // The page is there without this poster: it was finished, or filtered out.
      if (without > 5 || performance.now() - started > patienceMs) return fade(current, stage);
      watch = requestAnimationFrame(look);
    };
    watch = requestAnimationFrame(look);
  }

  function findSlot(id: string): HTMLElement | null {
    const visible = (element: HTMLElement | undefined) =>
      element?.isConnected && element.getClientRects().length > 0 ? element : null;
    const known = visible(slots.get(id));
    if (known) return known;
    const all = document.querySelectorAll<HTMLElement>(`[data-poster="${CSS.escape(id)}"]`);
    return [...all].find(visible) ?? null;
  }

  function dropInto(current: Flight, stage: Parts, slot: HTMLElement) {
    const before = current.running;
    fullBox(stage, 0);
    current.slot = slot;
    current.box = slotBox(stage, slot);
    const radius = parseFloat(getComputedStyle(slot).borderTopLeftRadius) || 0;
    stage.poster.style.borderRadius = `${radius / current.box.scale}px`;
    slot.style.opacity = "0";
    const done = fly(current, stage);
    for (const animation of before) animation.cancel();
    void done.then(
      () => flight === current && land(),
      () => undefined,
    );
  }

  function fade(current: Flight, stage: Parts) {
    const before = current.running;
    const animation = stage.layer.animate([{ opacity: 1 }, { opacity: 0 }], fadeMs);
    current.running = [...before, animation];
    void animation.finished.then(
      () => flight === current && land(),
      () => undefined,
    );
  }

  function tap(event: MouseEvent) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const link = (event.target as Element).closest?.("a");
    const poster = link?.querySelector<HTMLElement>("[data-poster]");
    const id = poster?.dataset.poster;
    if (!link || !poster || !id || link.pathname !== `/title/${id}`) return;
    leave(id, poster);
  }

  /** Moving the page by hand ends the flight, so nothing slides under a finger. */
  function interrupt() {
    if (flight && (flight.arrived || flight.to === 0)) land();
  }

  function follow() {
    if (page) scrolledTo = scrollY;
  }

  function mount(next: Parts) {
    parts = next;
    document.addEventListener("click", tap, true);
    window.addEventListener("popstate", goBack, true);
    window.addEventListener("scroll", follow, { passive: true });
    window.addEventListener("wheel", interrupt, { passive: true });
    window.addEventListener("touchmove", interrupt, { passive: true });
    return () => {
      land();
      parts = null;
      document.removeEventListener("click", tap, true);
      window.removeEventListener("popstate", goBack, true);
      window.removeEventListener("scroll", follow);
      window.removeEventListener("wheel", interrupt);
      window.removeEventListener("touchmove", interrupt);
    };
  }

  return { mount, arrive, landed };
}

const stage = createStage();

export const whenLanded = stage.landed;

/** Lets the poster land on this title page. Put the ref on the page itself. */
export function useArrival(id: string): RefObject<HTMLElement | null> {
  const main = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (main.current) return stage.arrive(id, main.current);
  }, [id]);
  return main;
}

/** The layer that carries the poster. It sits above every page and never takes a tap. */
export function PosterFlight() {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = layer.current;
    if (!root) return;
    const find = (name: string) => root.querySelector<HTMLElement>(`[data-part="${name}"]`)!;
    return stage.mount({
      layer: root,
      tint: find("tint"),
      poster: find("poster"),
      image: find("image"),
      cover: find("cover"),
      frame: find("frame"),
      words: find("words"),
    });
  }, []);

  return (
    <div
      ref={layer}
      hidden
      aria-hidden="true"
      inert
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      <div data-part="tint" className="absolute inset-0 bg-(--tint)" />
      <div
        data-part="poster"
        className="absolute top-0 left-0 aspect-2/3 origin-top-left overflow-hidden bg-raised-2 will-change-transform"
      >
        {/* The address is one the page has already loaded, so there is nothing to optimise. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img data-part="image" alt="" className="size-full object-cover" />
      </div>
      <div data-part="cover" className="absolute inset-x-0 top-0">
        <div data-part="frame" className="art-frame relative">
          <div className="art-melt" />
        </div>
        <div className="h-[300vh] bg-(--tint)" />
      </div>
      <div data-part="words" className="absolute inset-x-0 top-0" />
    </div>
  );
}
