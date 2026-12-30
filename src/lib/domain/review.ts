import { foundKey, type Found } from "./found.ts";
import type { SearchResult } from "./search.ts";
import type { TitleKind } from "./title.ts";

/** One title that could be the one in the notes. */
export type Choice = {
  /** Such as "movie-157336". */
  key: string;
  title: string;
  year: number | null;
  kind: TitleKind;
  posterUrl: string | null;
  overview: string | null;
};

/** One line of the notes that the owner has to settle. */
export type Doubt = {
  /** Its place in data/seed.json. */
  index: number;
  title: string;
  /** "2010, movie", or null when nobody knows what it is. */
  facts: string | null;
  check: string | null;
  reasons: string[];
  choices: Choice[];
};

/** What the owner picked. No picks means it is left out. */
export type Answer = Choice[];
export type Answers = Record<number, Answer>;

export type AddProgress = { added: number; total: number };

export const choiceFrom = (found: Found): Choice => ({
  key: foundKey(found), title: found.title, year: found.year, kind: found.kind,
  posterUrl: found.posterUrl, overview: found.overview,
});

export const choiceFromResult = (result: SearchResult): Choice => ({
  key: result.id, title: result.title, year: result.releaseYear, kind: result.kind,
  posterUrl: result.posterUrl, overview: null,
});
