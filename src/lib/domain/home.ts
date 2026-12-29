import { wantedByBoth, type Title } from "./title";

function matchedAt(title: Title): number {
  return Math.max(title.wants.you ?? 0, title.wants.partner ?? 0);
}

/** Unwatched titles you both want, the newest match first. */
export function sharedList(titles: Title[]): Title[] {
  return titles
    .filter((title) => title.status === "want" && wantedByBoth(title))
    .sort((a, b) => matchedAt(b) - matchedAt(a));
}

/** What Home picks from: the shared list, or everything unwatched until there is one. */
export function pickPool(titles: Title[]): Title[] {
  const shared = sharedList(titles);
  if (shared.length > 0) return shared;
  return titles
    .filter((title) => title.status === "want")
    .sort((a, b) => b.addedAt - a.addedAt);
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
