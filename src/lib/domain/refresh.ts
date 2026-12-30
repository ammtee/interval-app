import type { FoundDetails } from "./found.ts";
import { dayOf, releaseStatus } from "./release.ts";

const dayMs = 24 * 60 * 60 * 1000;
/** All the imported titles were looked up on one day, so they also grow old on one day. */
export const mostOld = 60;
/** TMDB allows 6 months. This leaves one to catch up in. */
const oldMs = 150 * dayMs;
/** Looked up already today, by an earlier run or when it was added. */
const recentMs = dayMs / 2;

type Release = { release_date: string | null; release_year: number | null; release_label: string | null };
type Row = Release & { status: "want" | "finished"; details_at: string | null };

/** What to look up today: everything whose date may still change, and the oldest of the rest. */
export function dueForRefresh<Title extends Row>(rows: Title[], now: number): Title[] {
  const age = (row: Row) => now - (row.details_at === null ? 0 : Date.parse(row.details_at));
  const today = dayOf(now);
  const yesterday = dayOf(now - dayMs);
  const mayChange = (row: Row) =>
    row.status === "want" &&
    (releaseStatus({ releaseDate: row.release_date, releaseYear: row.release_year, releaseLabel: row.release_label }, today) !== "out" ||
      (row.release_date !== null && row.release_date >= yesterday));
  const waiting = rows.filter((row) => mayChange(row) && age(row) > recentMs);
  const old = rows
    .filter((row) => !waiting.includes(row) && age(row) > oldMs)
    .sort((a, b) => age(b) - age(a))
    .slice(0, mostOld);
  return [...waiting, ...old];
}

/**
 * The dates to save. A year that does not fit the date that was found is one the owner typed, so it
 * stays. A year is never taken away because TMDB or IGDB has none.
 */
export function releaseFields(row: Release, details: Pick<FoundDetails, "year" | "releaseDate">): Partial<Release> {
  const typed = row.release_date !== null && row.release_year !== null && Number(row.release_date.slice(0, 4)) !== row.release_year;
  return {
    release_date: details.releaseDate,
    release_year: typed ? row.release_year : (details.year ?? row.release_year),
    ...(details.releaseDate ? { release_label: null } : {}),
  };
}
