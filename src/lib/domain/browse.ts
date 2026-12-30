import type { Title, TitleKind, TitleRegion } from "./title";

export type Sort = "added" | "rating";

export type BrowseFilter = {
  kind: TitleKind;
  /** Null means all. Games have no region. */
  region: TitleRegion | null;
  sort: Sort;
};

export type Shelf = { genre: string; titles: Title[] };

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
  const byGenre = new Map<string, Title[]>();
  for (const title of titles) {
    if (title.status !== "want" || title.kind !== kind) continue;
    if (kind !== "game" && region !== null && title.region !== region) continue;
    byGenre.set(title.genre, [...(byGenre.get(title.genre) ?? []), title]);
  }
  return [...byGenre]
    .map(([genre, group]) => ({ genre, titles: group.sort(compare(sort)) }))
    .sort((a, b) => b.titles.length - a.titles.length || a.genre.localeCompare(b.genre));
}
