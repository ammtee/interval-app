import type { Details } from "./categories";
import type { Title } from "./title";

/** Something that could be added. In phase 3 these come from TMDB and IGDB. */
export type SearchResult = Omit<Details, "moods" | "moodsSuggested"> & {
  id: string;
  posterUrl: string | null;
  tint: string | null;
};

/** Ignores capitals, accents and punctuation, so "hail mary" and "Hail, Mary" are the same. */
export function plain(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’.]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export const shortestQuery = 2;

/** Names that start with the words come first, then names that hold them. */
export function search<Item extends { title: string }>(items: Item[], query: string): Item[] {
  const words = plain(query);
  if (words.length < shortestQuery) return [];
  const starts: Item[] = [];
  const holds: Item[] = [];
  for (const item of items) {
    const name = plain(item.title);
    if (name.startsWith(words)) starts.push(item);
    else if (` ${name}`.includes(` ${words}`)) holds.push(item);
  }
  return [...starts, ...holds];
}

type Named = Pick<Title, "title" | "kind" | "releaseYear">;

/** The title already on the list that a search result is, finished ones included. */
export function findOnList(titles: Title[], result: Named): Title | undefined {
  return titles.find(
    (title) =>
      title.kind === result.kind &&
      title.releaseYear === result.releaseYear &&
      plain(title.title) === plain(result.title),
  );
}

/** For titles typed by hand, where the year may be missing or wrong, a matching name is enough. */
export function findLikely(titles: Title[], typed: Named, exceptId?: string): Title | undefined {
  const same = titles.filter(
    (title) =>
      title.id !== exceptId && title.kind === typed.kind && plain(title.title) === plain(typed.title),
  );
  return same.find((title) => title.releaseYear === typed.releaseYear) ?? same[0];
}
