import type { SupabaseClient } from "@supabase/supabase-js";
import { tintOf } from "../art/tint.ts";
import { dueForRefresh, releaseFields } from "../domain/refresh.ts";
import { moodsFor } from "../domain/suggest.ts";
import { gameDetails } from "../igdb/client.ts";
import { tmdbDetails } from "../tmdb/client.ts";
import { fewAtOnce } from "./few-at-once.ts";

/**
 * Looks up titles that are not out yet, and details that are getting old. Leaves alone what the two
 * of you decide: name, region, genre, note, a year you typed, and moods you have confirmed.
 */
export async function refreshTitles(db: SupabaseClient, now: number, deadline?: number) {
  const { data, error } = await db
    .from("titles")
    .select("id, status, genre, release_date, release_year, release_label, details_at, tmdb_type, tmdb_id, igdb_id, moods_suggested, poster_url, clean_poster_url, tint")
    .is("deleted_at", null)
    .or("tmdb_id.not.is.null,igdb_id.not.is.null");
  if (error) throw new Error(`The titles did not load: ${error.message}`);

  const due = dueForRefresh(data, now);
  const { done, failed } = await fewAtOnce(due, 6, async (row) => {
    const details = row.igdb_id ? await gameDetails(row.igdb_id) : await tmdbDetails(row.tmdb_type, row.tmdb_id);
    const art = details.cleanPosterUrl ?? details.posterUrl;
    const sameArt = art === (row.clean_poster_url ?? row.poster_url) && row.tint;
    const saved = await db.from("titles").update({
      ...releaseFields(row, details),
      imdb_id: details.imdbId,
      tmdb_rating: details.tmdbRating,
      platforms: details.platforms,
      season_episodes: details.seasonEpisodes,
      poster_url: details.posterUrl,
      clean_poster_url: details.cleanPosterUrl,
      backdrop_url: details.backdropUrl,
      tint: sameArt ? row.tint : art && (await tintOf(art)),
      overview: details.overview,
      trailer_key: details.trailerKey,
      runtime_min: details.runtimeMin,
      ...(row.moods_suggested ? { moods: moodsFor(row.genre, details, details.keywords) } : {}),
      details_at: new Date(now).toISOString(),
    }).eq("id", row.id);
    if (saved.error) throw new Error(saved.error.message);
  }, deadline);
  return { due: due.length, done, failed };
}
