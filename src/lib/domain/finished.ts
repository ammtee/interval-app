import { dayOf } from "./release";
import type { Title } from "./title";

const months = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export type FinishedMonth = { label: string; titles: Title[] };

/** "28 Dec" */
export function shortDate(time: number): string {
  const [, month, day] = dayOf(time).split("-").map(Number);
  return `${day} ${months[month - 1].slice(0, 3)}`;
}

/** Watched and played titles by month, the newest first. */
export function finishedMonths(titles: Title[]): FinishedMonth[] {
  const finished = titles
    .filter((title) => title.status === "finished" && title.finishedAt !== null)
    .sort((a, b) => b.finishedAt! - a.finishedAt!);
  if (finished.length === 0) return [];

  // A month names its year once it is not the year at the top of the page.
  const newestYear = dayOf(finished[0].finishedAt!).slice(0, 4);
  const groups: FinishedMonth[] = [];
  for (const title of finished) {
    const [year, month] = dayOf(title.finishedAt!).split("-");
    const label = `${months[Number(month) - 1]}${year === newestYear ? "" : ` ${year}`}`;
    const last = groups.at(-1);
    if (last?.label === label) last.titles.push(title);
    else groups.push({ label, titles: [title] });
  }
  return groups;
}

/** "5 since November" */
export function finishedSince(groups: FinishedMonth[]): string | null {
  const oldest = groups.at(-1);
  if (!oldest) return null;
  const count = groups.reduce((sum, group) => sum + group.titles.length, 0);
  return `${count} since ${oldest.label}`;
}
