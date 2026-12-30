import { readyTonight } from "./release";
import type { Title } from "./title";

/** When the newest of its wants was given. */
function matchedAt(title: Title): number {
  return Math.max(title.wants.you ?? 0, title.wants.partner ?? 0);
}

export type Who = "both" | "you" | "partner";

/** Unwatched titles wanted by both, only by you, or only by the other person. Newest first. */
export function wantedBy(titles: Title[], who: Who): Title[] {
  return titles
    .filter(({ status, wants }) => {
      if (status !== "want") return false;
      const you = wants.you !== null;
      const partner = wants.partner !== null;
      if (who === "both") return you && partner;
      return who === "you" ? you && !partner : partner && !you;
    })
    .sort((a, b) => matchedAt(b) - matchedAt(a) || b.addedAt - a.addedAt);
}

export function sharedList(titles: Title[]): Title[] {
  return wantedBy(titles, "both");
}

/** What Home picks from: the shared list, or everything unwatched until there is one. All of it is out. */
export function pickPool(titles: Title[], today: string): Title[] {
  const ready = readyTonight(titles, today);
  const shared = sharedList(ready);
  return shared.length > 0 ? shared : ready.sort((a, b) => b.addedAt - a.addedAt);
}

/** Another pick at random, never the same one twice in a row. */
export function shuffle(
  pool: Title[],
  currentId: string | undefined,
  random: () => number = Math.random,
): Title | undefined {
  const others = pool.filter((title) => title.id !== currentId);
  return others[Math.floor(random() * others.length)] ?? pool[0];
}
