import { useLayoutEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { whenLanded } from "@/components/motion/poster-flight";
import type { Title } from "@/lib/domain/title";
import { useList } from "./list-provider";

const leaveMs = 260;
const settle = "cubic-bezier(0.2, 0.8, 0.2, 1)";

const wantedIds = (titles: Title[]) =>
  titles.filter((title) => title.status === "want").map((title) => title.id);

/**
 * The titles, for a screen that lists what you still want. One that was finished on its own page
 * stays until this screen is seen again. Then its poster lifts away and the others move up.
 */
export function useListed(): Title[] {
  const { titles } = useList();
  const [seen, setSeen] = useState(() => wantedIds(titles));

  const { listed, leaving } = useMemo(() => {
    const known = new Set(seen);
    const gone = titles.filter((title) => title.status === "finished" && known.has(title.id));
    const ids = new Set(gone.map((title) => title.id));
    return {
      leaving: gone.map((title) => title.id),
      listed: gone.length
        ? titles.map((title) => (ids.has(title.id) ? { ...title, status: "want" as const } : title))
        : titles,
    };
  }, [titles, seen]);

  // Runs again each time the screen comes back into view.
  useLayoutEffect(() => {
    let current = true;
    const update = () => setSeen(wantedIds(titles));
    if (leaving.length === 0) {
      const now = wantedIds(titles);
      if (now.length !== seen.length || now.some((id, index) => id !== seen[index])) {
        queueMicrotask(() => current && update());
      }
    } else {
      // One frame later, a poster on its way back to this screen has taken off.
      requestAnimationFrame(() => {
        void whenLanded().then(() => current && lift(leaving, update));
      });
    }
    return () => {
      current = false;
    };
  }, [titles, leaving, seen]);

  return listed;
}

/** Lifts these posters away while the ones after them close the gap. */
export function lift(ids: string[], update: () => void) {
  const items = ids.flatMap((id) =>
    [...document.querySelectorAll(`main li [data-poster="${CSS.escape(id)}"]`)].flatMap(
      (poster) => poster.closest("li") ?? [],
    ),
  );
  const onScreen = items.filter((item) => item.checkVisibility() && nearby(item));
  const lists = [...new Set(onScreen.map((item) => item.parentElement!))];
  const neighbours = lists.flatMap((list) =>
    [...list.children].filter((child) => !items.includes(child as HTMLLIElement) && nearby(child)),
  );
  const before = new Map(neighbours.map((item) => [item, item.getBoundingClientRect()]));
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  for (const item of onScreen) {
    const { left, top, width } = item.getBoundingClientRect();
    const copy = item.cloneNode(true) as HTMLElement;
    copy.inert = true;
    Object.assign(copy.style, {
      position: "fixed",
      left: `${left}px`,
      top: `${top}px`,
      width: `${width}px`,
      zIndex: "10",
      listStyle: "none",
      pointerEvents: "none",
    });
    document.body.append(copy);
    const away = still ? "none" : "translateY(-28px) scale(1.04)";
    const animation = copy.animate(
      [{ opacity: 1, transform: "none" }, { opacity: 0, transform: away }],
      { duration: still ? 120 : leaveMs, easing: "ease-out", fill: "forwards" },
    );
    animation.onfinish = () => copy.remove();
  }

  // A row that snaps would chase its posters while they move.
  for (const list of lists) list.style.scrollSnapType = "none";
  setTimeout(() => {
    for (const list of lists) list.style.scrollSnapType = "";
  }, leaveMs + 40);

  flushSync(update);
  if (still) return;
  for (const [item, old] of before) {
    if (!item.isConnected) continue;
    const now = item.getBoundingClientRect();
    const x = old.left - now.left;
    const y = old.top - now.top;
    if (x === 0 && y === 0) continue;
    item.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], {
      duration: leaveMs,
      easing: settle,
    });
  }
}

/** On the screen, or just off its edge, where a neighbour may slide in from. */
function nearby(item: Element): boolean {
  const { left, right, top, bottom } = item.getBoundingClientRect();
  const margin = 200;
  return (
    right > -margin && left < innerWidth + margin && bottom > -margin && top < innerHeight + margin
  );
}
