import { z } from "zod";
import type { TitleKind, TitleRegion } from "@/lib/domain/title";

/** Everything a friend's browser is sent about a title. Nothing is added here without asking. */
export type PublicTitle = {
  title: string;
  kind: TitleKind;
  region: TitleRegion | null;
  genre: string;
  releaseYear: number | null;
  releaseLabel: string | null;
  posterUrl: string | null;
  tint: string | null;
  tmdbRating: number | null;
};

const row = z.object({
  title: z.string(),
  kind: z.enum(["movie", "series", "game"]),
  region: z.enum(["hollywood", "bollywood", "anime", "international"]).nullable(),
  genre: z.string(),
  release_year: z.number().nullable(),
  release_label: z.string().nullable(),
  poster_url: z.string().nullable(),
  tint: z.string().nullable(),
  tmdb_rating: z.number().nullable(),
});

/** Picks out what the page draws. Whatever else the database sends goes no further. */
export function publicTitles(rows: unknown): PublicTitle[] {
  return z.array(row).parse(rows).map((from) => ({
    title: from.title,
    kind: from.kind,
    region: from.region,
    genre: from.genre,
    releaseYear: from.release_year,
    releaseLabel: from.release_label,
    posterUrl: from.poster_url,
    tint: from.tint,
    // TMDB says 0 when nobody has voted.
    tmdbRating: from.tmdb_rating || null,
  }));
}

/** The same rule the database has for the end of the address. */
export const slugRule = /^[A-Za-z0-9_-]{16,64}$/;
