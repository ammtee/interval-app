import type { TitleKind } from "./title";

/** Where a title was found: TMDB's films, TMDB's series, or IGDB. */
export type Source = "movie" | "tv" | "game";

/** One search result from TMDB or IGDB, in the same words for both. */
export type Found = {
  source: Source;
  sourceId: number;
  title: string;
  originalTitle: string | null;
  kind: TitleKind;
  year: number | null;
  /** The original language, such as "en". Games have none. */
  language: string | null;
  genreIds: number[];
  posterUrl: string | null;
  overview: string | null;
  /** How many people rated it there. Tells a well-known title from an obscure one. */
  votes: number;
};

/** Everything kept about a chosen title. */
export type FoundDetails = Found & {
  releaseDate: string | null;
  imdbId: string | null;
  tmdbRating: number | null;
  runtimeMin: number | null;
  seasonEpisodes: number[];
  platforms: string[];
  /** A poster without words, for full-screen views. */
  cleanPosterUrl: string | null;
  backdropUrl: string | null;
  trailerKey: string | null;
  keywords: string[];
};

export const foundKey = ({ source, sourceId }: Pick<Found, "source" | "sourceId">): string =>
  `${source}-${sourceId}`;

export function parseFoundKey(key: string): Pick<Found, "source" | "sourceId"> | null {
  const match = /^(movie|tv|game)-([1-9]\d{0,9})$/.exec(key);
  return match && { source: match[1] as Source, sourceId: Number(match[2]) };
}
