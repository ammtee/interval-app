import type { Mood } from "./categories";
import type { SeasonProgress } from "./progress";

export type TitleKind = "movie" | "series" | "game";
export type TitleRegion = "hollywood" | "bollywood" | "anime" | "international";
export type TitleStatus = "want" | "finished";

/** One title on the list. Follows the `titles` table, in the words the app uses. */
export type Title = {
  id: string;
  /** Where it was found, such as "movie-157336". Null for a title typed by hand. */
  sourceKey: string | null;
  title: string;
  kind: TitleKind;
  region: TitleRegion | null;
  genre: string;
  releaseYear: number | null;
  /** The full date, such as "2014-11-05", when it is known. */
  releaseDate: string | null;
  /** Used in place of a year when the date is loose, such as "TBA". */
  releaseLabel: string | null;
  status: TitleStatus;
  /** Members only. Never on the public page. */
  /** When it was finished, or null while it is still wanted. */
  finishedAt: number | null;
  imdbRating: number | null;
  /** The film, or one episode of a series. */
  runtimeMin: number | null;
  /** Episodes in each season, in order. */
  seasonEpisodes: number[];
  /** One entry a season, from the first. Seasons nobody has started can be missing. */
  progress: SeasonProgress[];
  platforms: string[];
  posterUrl: string | null;
  /** The poster without words, for full-screen views. */
  cleanPosterUrl: string | null;
  /** The wide picture. */
  backdropUrl: string | null;
  /** The dark colour taken from the artwork. */
  tint: string | null;
  /** Up to three. */
  moods: Mood[];
  /** True until someone confirms or changes them. */
  moodsSuggested: boolean;
  overview: string | null;
  note: string | null;
  /** Milliseconds, so newest can come first. */
  addedAt: number;
  /** When each person said they want it, or null. */
  wants: Wants;
};

export type Wants = { you: number | null; partner: number | null };

/** "2 h 49", "2 h" on the hour, "50 min" under an hour. */
export function formatLength(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest}`;
}

export function formatRating(rating: number): string {
  return rating.toFixed(1);
}

export function episodeCount(title: Title): number {
  return title.seasonEpisodes.reduce((sum, count) => sum + count, 0);
}

/** The middle fact on Home: a film's length, a series' episodes, or a game's platforms. */
export function lengthFact(title: Title): string | null {
  if (title.kind === "game") return title.platforms.join(", ") || null;
  if (title.kind === "series") {
    const episodes = episodeCount(title);
    if (episodes > 0) return `${episodes} ${episodes === 1 ? "episode" : "episodes"}`;
  }
  return title.runtimeMin === null ? null : formatLength(title.runtimeMin);
}

export const kindName: Record<TitleKind, string> = {
  movie: "Movie",
  series: "Season",
  game: "Game",
};

export function releaseText(title: Pick<Title, "releaseLabel" | "releaseYear">): string | null {
  return title.releaseLabel ?? title.releaseYear?.toString() ?? null;
}

export function trailerSearchUrl(title: Title): string {
  const query = [title.title, title.releaseYear, "trailer"].filter(Boolean).join(" ");
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

/** "2014, movie, sci-fi". Used under a name in lists. */
export function rowFacts(title: Pick<Title, "releaseLabel" | "releaseYear" | "kind">, ...more: string[]): string {
  return [releaseText(title), kindName[title.kind].toLowerCase(), ...more]
    .filter(Boolean)
    .join(", ");
}

export function finishedVerb(kind: TitleKind): "played" | "watched" {
  return kind === "game" ? "played" : "watched";
}

/** For full-screen views: no words on it if possible, so the title is not written twice. */
export function fullArt(title: Pick<Title, "posterUrl" | "cleanPosterUrl" | "backdropUrl">): string | null {
  return title.cleanPosterUrl ?? title.backdropUrl ?? title.posterUrl;
}

export function wantedByBoth(title: Title): boolean {
  return title.wants.you !== null && title.wants.partner !== null;
}
