import type { Title } from "./title";

/** The two of them are in different places, so a day is the same day for both. As for reminders. */
const zone = "Asia/Riyadh";
const parts = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" });

/** The day a moment falls on, such as "2026-12-30". The same on the server and on every phone. */
export function dayOf(time: number): string {
  const found = Object.fromEntries(parts.formatToParts(time).map(({ type, value }) => [type, value]));
  return `${found.year}-${found.month}-${found.day}`;
}

export type ReleaseStatus = "out" | "soon" | "unknown";

/** Whether it can be watched or played yet. Today is a day, such as "2026-12-30". */
export function releaseStatus(
  { releaseDate, releaseYear, releaseLabel }: Pick<Title, "releaseDate" | "releaseYear" | "releaseLabel">,
  today: string,
): ReleaseStatus {
  // A year the owner changed says more than the date that was found.
  if (releaseDate !== null && (releaseYear === null || Number(releaseDate.slice(0, 4)) === releaseYear)) {
    return releaseDate <= today ? "out" : "soon";
  }
  if (releaseYear === null) return releaseLabel === null ? "unknown" : "soon";
  const thisYear = Number(today.slice(0, 4));
  if (releaseYear === thisYear) return "unknown";
  return releaseYear < thisYear ? "out" : "soon";
}

/** Everything unwatched that could be put on tonight. Only what is known not to be out is left out. */
export function readyTonight(titles: Title[], today: string): Title[] {
  return titles.filter((title) => title.status === "want" && releaseStatus(title, today) !== "soon");
}
