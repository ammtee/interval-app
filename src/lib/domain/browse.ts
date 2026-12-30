import type { Title, TitleKind, TitleRegion } from "./title";

export type Sort = "added" | "rating";

export type BrowseFilter = {
  kind: TitleKind;
  /** Null means all. Games have no region. */
  region: TitleRegion | null;
  sort: Sort;
};

export type Shelf<Item = Title> = { genre: string; titles: Item[] };

function compare(sort: Sort) {
  return (a: Title, b: Title) => {
    if (sort === "rating") {
      // Titles without a rating go last.
      const difference = (b.imdbRating ?? -1) - (a.imdbRating ?? -1);
      if (difference !== 0) return difference;
    }
    return b.addedAt - a.addedAt;
  };
}

/** Unwatched titles in genre shelves, the fullest shelf first. */
export function shelves(titles: Title[], { kind, region, sort }: BrowseFilter): Shelf[] {
  const shown = titles.filter(
    (title) =>
      title.status === "want" &&
      title.kind === kind &&
      (kind === "game" || region === null || title.region === region),
  );
  return byGenre(shown.sort(compare(sort)));
}

/** Titles in genre shelves, the fullest shelf first. Each keeps the order it was given. */
export function byGenre<Item extends { genre: string }>(titles: Item[]): Shelf<Item>[] {
  const groups = new Map<string, Item[]>();
  for (const title of titles) groups.set(title.genre, [...(groups.get(title.genre) ?? []), title]);
  return [...groups]
    .map(([genre, group]) => ({ genre, titles: group }))
    .sort((a, b) => b.titles.length - a.titles.length || a.genre.localeCompare(b.genre));
}
