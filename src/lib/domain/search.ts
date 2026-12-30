import type { Details } from "./categories";
import { parseFoundKey } from "./found.ts";
import type { Title } from "./title";

/** Something that could be added, from TMDB or IGDB. */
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

/** What /api/search sends back. */
export type SearchReply = { results: SearchResult[]; missing: "screen" | "games" | null };

/** Puts the nearest names first, and otherwise takes turns between films and games. */
export function blend<Item extends { title: string }>(query: string, screen: Item[], games: Item[]): Item[] {
  const words = plain(query);
  const nearness = ({ title }: Item) => {
    const name = plain(title);
    return name === words ? 0 : name.startsWith(words) ? 1 : 2;
  };
  return [screen, games]
    .flatMap((items, from) => items.map((item, at) => ({ item, order: at * 2 + from })))
    .toSorted((a, b) => nearness(a.item) - nearness(b.item) || a.order - b.order)
    .map(({ item }) => item);
}

type Named = Pick<Title, "title" | "kind" | "releaseYear">;

/**
 * The title already on the list that a search result is, finished ones included. Its number at TMDB
 * or IGDB decides, so a title that was renamed is still known. The name decides only for titles
 * typed by hand.
 */
export function findOnList(titles: Title[], result: Named & { id?: string }): Title | undefined {
  const key = result.id !== undefined && parseFoundKey(result.id) ? result.id : null;
  const same = key === null ? undefined : titles.find((title) => title.sourceKey === key);
  return same ?? titles.find(
    (title) =>
      (key === null || title.sourceKey === null) &&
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
