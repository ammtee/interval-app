import { wantSentence, type Partner } from "./partner.ts";
import { dayOf } from "./release.ts";

const dayMs = 24 * 60 * 60 * 1000;

export type ReleaseRow = {
  id: string;
  title: string;
  kind: "movie" | "series" | "game";
  release_date: string | null;
  release_year: number | null;
  poster_url: string | null;
  wants: { user_id: string; created_at: string }[];
};
export type Reminder = { titleId: string; title: string; body: string; posterUrl: string | null };

/** The days a reminder can be about: today, and yesterday in case that run never happened. */
export const reminderDays = (now: number) => ({ today: dayOf(now), yesterday: dayOf(now - dayMs) });

/** What to tell one person today, about titles still to watch on their list. */
export function remindersFor(me: string, partner: Partner, titles: ReleaseRow[], now: number): Reminder[] {
  const { today, yesterday } = reminderDays(now);
  return titles.flatMap((row) => {
    if (row.wants.length === 0 || (row.release_date !== today && row.release_date !== yesterday)) return [];
    // A year the owner typed says more than the date that was found.
    if (row.release_year !== null && Number(row.release_date.slice(0, 4)) !== row.release_year) return [];
    const late = row.release_date === yesterday;
    // Added since it came out, so it is no news.
    if (late && row.wants.every((want) => dayOf(Date.parse(want.created_at)) > yesterday)) return [];

    const at = (mine: boolean) => {
      const want = row.wants.find(({ user_id }) => (user_id === me) === mine);
      return want ? Date.parse(want.created_at) : null;
    };
    const sentence = `${wantSentence({ you: at(true), partner: at(false) }, partner)}.`;
    return [{
      titleId: row.id,
      title: late ? `${row.title} came out yesterday` : `${row.title} is out today`,
      // The date of a series is that of its first episode.
      body: row.kind === "series" ? `Episode 1. ${sentence}` : sentence,
      posterUrl: row.poster_url,
    }];
  });
}
