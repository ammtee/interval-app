import { genresFor } from "./categories.ts";
import type { FoundDetails } from "./found.ts";
import type { Seed } from "./match.ts";
import { plain } from "./search.ts";
import { genreFor, moodsFor, regionFor } from "./suggest.ts";

/**
 * A title from the notes, with what was found about it, ready for the `titles` table. The owner's
 * own region and genre stay when this is the title they were written for. If he chose a different
 * one, they are suggested afresh.
 */
export function toRow(seed: Seed, details: FoundDetails, tint: string | null) {
  const asWritten = seed.kind === details.kind && seed.release_year === details.year;
  const sameName = asWritten && plain(seed.title) === plain(details.title);
  const genre =
    asWritten && genresFor(details.kind).includes(seed.genre) ? seed.genre : genreFor(details, details.keywords);
  return {
    kind: details.kind,
    region: details.kind === "game" ? null : ((asWritten ? seed.region : null) ?? regionFor(details)),
    genre,
    title: (sameName ? seed.title : details.title).slice(0, 200),
    release_year: details.year,
    release_date: details.releaseDate,
    release_label: details.releaseDate === null ? (seed.release_label ?? null) : null,
    tmdb_type: details.source === "game" ? null : details.source,
    tmdb_id: details.source === "game" ? null : details.sourceId,
    igdb_id: details.source === "game" ? details.sourceId : null,
    imdb_id: details.imdbId,
    tmdb_rating: details.tmdbRating,
    moods: moodsFor(genre, details, details.keywords),
    platforms: details.platforms,
    season_episodes: details.seasonEpisodes,
    poster_url: details.posterUrl,
    clean_poster_url: details.cleanPosterUrl,
    backdrop_url: details.backdropUrl,
    tint,
    overview: details.overview,
    trailer_key: details.trailerKey,
    runtime_min: details.runtimeMin,
  };
}
