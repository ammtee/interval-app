import type { Title, TitleKind, TitleRegion } from "./title";

/* The owner's own categories, from docs/PRODUCT.md. Not TMDB's. */

export const regions: { value: TitleRegion; label: string }[] = [
  { value: "hollywood", label: "Hollywood" },
  { value: "bollywood", label: "Bollywood" },
  { value: "anime", label: "Anime" },
  { value: "international", label: "International" },
];

const screenGenres = [
  "Action", "Adventure", "Comedy", "Crime", "Drama", "True story", "Mystery & thriller",
  "Horror", "Sci-fi", "Fantasy", "Romance", "Family & animation", "Sports",
];
const gameGenres = [
  "Action & adventure", "Shooter", "RPG", "Story", "Horror", "Co-op & simulation",
  "Sports & racing",
];

export function genresFor(kind: TitleKind): string[] {
  return kind === "game" ? gameGenres : screenGenres;
}

export const moods = [
  "Funny", "Cosy", "Romantic", "Tense", "Scary", "Epic", "Thoughtful",
] as const;
export type Mood = (typeof moods)[number];
export const mostMoods = 3;

const moodByGenre: Record<string, Mood[]> = {
  Action: ["Epic"],
  Adventure: ["Epic"],
  Comedy: ["Funny"],
  Crime: ["Tense"],
  Drama: ["Thoughtful"],
  "True story": ["Thoughtful"],
  "Mystery & thriller": ["Tense"],
  Horror: ["Scary", "Tense"],
  "Sci-fi": ["Epic", "Thoughtful"],
  Fantasy: ["Epic"],
  Romance: ["Romantic"],
  "Family & animation": ["Cosy", "Funny"],
  "Action & adventure": ["Epic"],
  Shooter: ["Tense"],
  RPG: ["Epic"],
  Story: ["Thoughtful"],
  "Co-op & simulation": ["Funny"],
};

/** A first guess from the genre. Phase 3 adds TMDB's keywords. */
export function suggestMoods(genre: string): Mood[] {
  return moodByGenre[genre] ?? [];
}

/** What the owner fills in or changes about a title. */
export type Details = Pick<
  Title,
  "title" | "kind" | "region" | "genre" | "releaseYear" | "moods" | "moodsSuggested"
>;
