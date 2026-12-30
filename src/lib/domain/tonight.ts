import type { Mood } from "./categories";
import { readyTonight } from "./release";
import { formatLength, wantedByBoth, type Title } from "./title";

export const times = [30, 60, 105, 135, null] as const;
export const ratings = [null, 6, 7, 8] as const;

export type Tonight = {
  /** Minutes you have. Null means any length. */
  minutes: number | null;
  /** Any one of them is enough. None means any mood. */
  moods: Mood[];
  /** Null means any rating, and none. */
  rating: number | null;
  onlyBoth: boolean;
};

export const usualTonight: Tonight = { minutes: 135, moods: [], rating: null, onlyBoth: false };

export function timeLabel(minutes: number | null): string {
  return minutes === null ? "Any" : formatLength(minutes);
}

/**
 * Unwatched titles that are out and fit, best rated first. A series counts by one episode. A title whose
 * length is not known, as with every game, only fits when there is no limit.
 */
export function fitsTonight(
  titles: Title[],
  { minutes, moods, rating, onlyBoth }: Tonight,
  today: string,
): Title[] {
  return readyTonight(titles, today)
    .filter((title) => {
      if (minutes !== null && (title.runtimeMin === null || title.runtimeMin > minutes)) return false;
      if (moods.length > 0 && !moods.some((mood) => title.moods.includes(mood))) return false;
      if (rating !== null && (title.imdbRating === null || title.imdbRating < rating)) return false;
      return !onlyBoth || wantedByBoth(title);
    })
    .sort((a, b) => (b.imdbRating ?? -1) - (a.imdbRating ?? -1) || b.addedAt - a.addedAt);
}
