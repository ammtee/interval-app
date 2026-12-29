import type { Title } from "./title";

/** The last episode each of you watched in one season. 0 is none. */
export type SeasonProgress = { you: number; partner: number };

export function seasonProgress(title: Title, season: number): SeasonProgress {
  return title.progress[season - 1] ?? { you: 0, partner: 0 };
}

export function seasonDone(title: Title, season: number): boolean {
  const { you, partner } = seasonProgress(title, season);
  const episodes = title.seasonEpisodes[season - 1];
  return you >= episodes && partner >= episodes;
}

/** The first season you have not both finished, or the last one. */
export function currentSeason(title: Title): number {
  const seasons = title.seasonEpisodes.map((_, index) => index + 1);
  return seasons.find((season) => !seasonDone(title, season)) ?? seasons.length;
}

/** The next episode for whoever is behind. */
export function nextEpisode({ you, partner }: SeasonProgress): number {
  return Math.min(you, partner) + 1;
}

/** Both have now seen this episode. Whoever was further along stays there. */
export function weWatched(progress: SeasonProgress): SeasonProgress {
  const episode = nextEpisode(progress);
  return {
    you: Math.max(progress.you, episode),
    partner: Math.max(progress.partner, episode),
  };
}

/** Puts both at an episode. Tapping the one you are both at takes it back. */
export function setBoth({ you, partner }: SeasonProgress, episode: number): SeasonProgress {
  const to = you === episode && partner === episode ? episode - 1 : episode;
  return { you: to, partner: to };
}

/** The line on the title page that leads to the episodes. */
export function progressText(title: Title): string {
  const season = currentSeason(title);
  const { you } = seasonProgress(title, season);
  if (season === 1 && you === 0) return "Not started";
  const count = `${you} of ${title.seasonEpisodes[season - 1]}`;
  return title.seasonEpisodes.length === 1 ? count : `Season ${season}, ${count}`;
}
