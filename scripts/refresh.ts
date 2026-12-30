/*
 * Fetches details again before TMDB's six months are up: npm run refresh
 * Leaves alone what the owner decides: name, region, genre, note, and moods he has confirmed.
 */
import { tintOf } from "../src/lib/art/tint.ts";
import { moodsFor } from "../src/lib/domain/suggest.ts";
import { gameDetails } from "../src/lib/igdb/client.ts";
import { tmdbDetails } from "../src/lib/tmdb/client.ts";
import { fewAtOnce, openList } from "./list.ts";

const db = openList();
const old = new Date();
old.setMonth(old.getMonth() - 5);

const { data, error } = await db
  .from("titles")
  .select("id, genre, tmdb_type, tmdb_id, igdb_id, moods, moods_suggested, poster_url, clean_poster_url, tint")
  .is("deleted_at", null)
  .lt("details_at", old.toISOString());
if (error) throw new Error(`The titles did not load: ${error.message}`);

const failed = await fewAtOnce(data, 6, async (row) => {
  if (!row.igdb_id && !row.tmdb_id) return;
  const details = row.igdb_id ? await gameDetails(row.igdb_id) : await tmdbDetails(row.tmdb_type, row.tmdb_id);
  const art = details.cleanPosterUrl ?? details.posterUrl;
  const sameArt = art === (row.clean_poster_url ?? row.poster_url) && row.tint;
  const saved = await db.from("titles").update({
    release_year: details.year,
    release_date: details.releaseDate,
    ...(details.releaseDate ? { release_label: null } : {}),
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
    details_at: new Date().toISOString(),
  }).eq("id", row.id);
  if (saved.error) throw new Error(saved.error.message);
});
console.log(`${data.length} titles were due. Refreshed: ${data.length - failed}. Failed: ${failed}.`);
if (failed) process.exitCode = 1;
