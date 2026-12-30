import type { Title } from "./title";

/** The last episode each of you watched in one season. 0 is none. */
export type SeasonProgress = { you: number; partner: number };

/**
 * One tap, said so that saving it twice does no harm.
 * together: whoever is behind moves up to this episode, and nobody moves back.
 * both: both are now exactly here. me: only you are.
 */
export type ProgressStep = { season: number; step: "together" | "both" | "me"; episode: number };

export function seasonProgress(title: Title, season: number): SeasonProgress {
  return title.progress[season - 1] ?? { you: 0, partner: 0 };
}

/** Until the other person has joined, only your own episodes count. */
const counted = ({ you, partner }: SeasonProgress, joined: boolean): SeasonProgress => ({
  you,
  partner: joined ? partner : you,
});

export function seasonDone(title: Title, season: number, joined: boolean): boolean {
  const { you, partner } = counted(seasonProgress(title, season), joined);
  const episodes = title.seasonEpisodes[season - 1];
  return you >= episodes && partner >= episodes;
}

/** The first season you have not both finished, or the last one. */
export function currentSeason(title: Title, joined: boolean): number {
  const seasons = title.seasonEpisodes.map((_, index) => index + 1);
  return seasons.find((season) => !seasonDone(title, season, joined)) ?? seasons.length;
}

/** The next episode for whoever is behind. */
export function nextEpisode(progress: SeasonProgress, joined: boolean): number {
  const { you, partner } = counted(progress, joined);
  return Math.min(you, partner) + 1;
}

/** The big button: the next episode was watched, by both of you once there are two. */
export function watchedNext(progress: SeasonProgress, season: number, joined: boolean): ProgressStep {
  return { season, step: joined ? "together" : "me", episode: nextEpisode(progress, joined) };
}

/** Tapping an episode puts you there. Tapping the one you are at takes it back. */
export function tapEpisode(
  progress: SeasonProgress,
  season: number,
  episode: number,
  joined: boolean,
): ProgressStep {
  const { you, partner } = counted(progress, joined);
  const there = you === episode && partner === episode;
  return { season, step: joined ? "both" : "me", episode: there ? episode - 1 : episode };
}

/** The same rules as watched_together and set_progress in the database. */
export function takeStep({ you, partner }: SeasonProgress, { step, episode }: ProgressStep): SeasonProgress {
  if (step === "me") return { you: episode, partner };
  if (step === "both") return { you: episode, partner: episode };
  return { you: Math.max(you, episode), partner: Math.max(partner, episode) };
}

/** The line on the title page that leads to the episodes. */
export function progressText(title: Title, joined: boolean): string {
  const season = currentSeason(title, joined);
  const { you } = seasonProgress(title, season);
  if (season === 1 && you === 0) return "Not started";
  const count = `${you} of ${title.seasonEpisodes[season - 1]}`;
  return title.seasonEpisodes.length === 1 ? count : `Season ${season}, ${count}`;
}
