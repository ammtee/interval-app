import { z } from "zod";
import type { Found, FoundDetails } from "../domain/found.ts";

/* Server only. Also run by scripts/import.ts, so it cannot import "server-only". */

const api = "https://api.themoviedb.org/3";
const art = "https://image.tmdb.org/t/p/original";
const mostTries = 3;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function ask(path: string, params: Record<string, string> = {}): Promise<unknown> {
  const token = process.env.TMDB_READ_TOKEN;
  if (!token) throw new Error("TMDB_READ_TOKEN is missing from .env.local");
  const url = `${api}${path}?${new URLSearchParams(params)}`;
  for (let tries = 1; ; tries += 1) {
    const reply = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
    });
    if (reply.ok) return reply.json();
    if (tries === mostTries || (reply.status !== 429 && reply.status < 500)) {
      throw new Error(`TMDB replied ${reply.status}`);
    }
    await wait((Number(reply.headers.get("retry-after")) || tries) * 1000);
  }
}

const date = z.string().nullish().transform((value) => (/^\d{4}-\d\d-\d\d$/.test(value ?? "") ? value! : null));
const words = z.string().nullish().transform((value) => value?.trim() || null);
const picture = z.string().nullish().transform((path) => (path ? art + path : null));

const shared = {
  id: z.number().int(),
  original_language: z.string(),
  overview: words,
  poster_path: picture,
  vote_count: z.number().nullish().transform((count) => count ?? 0),
};
const movieNames = { title: z.string(), original_title: z.string(), release_date: date };
const tvNames = { name: z.string(), original_name: z.string(), first_air_date: date };
const genreIds = { genre_ids: z.array(z.number()).default([]) };

const movieResult = z.object({ ...shared, ...movieNames, ...genreIds });
const tvResult = z.object({ ...shared, ...tvNames, ...genreIds });
type Shared = Pick<z.infer<typeof movieResult>, "id" | "original_language" | "overview" | "poster_path" | "vote_count">;

const common = (row: Shared, ids: number[], day: string | null) => ({
  sourceId: row.id,
  language: row.original_language,
  overview: row.overview,
  posterUrl: row.poster_path,
  votes: row.vote_count,
  genreIds: ids,
  year: day ? Number(day.slice(0, 4)) : null,
});
type Names<Row> = Omit<Row, "genre_ids">;
const fromMovie = (row: Names<z.infer<typeof movieResult>>, ids: number[]): Found => ({
  ...common(row, ids, row.release_date),
  source: "movie", kind: "movie", title: row.title, originalTitle: row.original_title,
});
const fromTv = (row: Names<z.infer<typeof tvResult>>, ids: number[]): Found => ({
  ...common(row, ids, row.first_air_date),
  source: "tv", kind: "series", title: row.name, originalTitle: row.original_name,
});

export async function searchMovies(query: string, year?: number): Promise<Found[]> {
  const reply = await ask("/search/movie", {
    query, include_adult: "false", ...(year ? { primary_release_year: String(year) } : {}),
  });
  return z.object({ results: z.array(movieResult) }).parse(reply).results.map((row) => fromMovie(row, row.genre_ids));
}

export async function searchSeries(query: string, year?: number): Promise<Found[]> {
  const reply = await ask("/search/tv", {
    query, include_adult: "false", ...(year ? { first_air_date_year: String(year) } : {}),
  });
  return z.object({ results: z.array(tvResult) }).parse(reply).results.map((row) => fromTv(row, row.genre_ids));
}

/** Films and series together, in TMDB's own order. People are left out. */
export async function searchTmdb(query: string): Promise<Found[]> {
  const reply = await ask("/search/multi", { query, include_adult: "false" });
  const { results } = z.object({ results: z.array(z.looseObject({ media_type: z.string() })) }).parse(reply);
  return results.flatMap((row) => {
    if (row.media_type === "movie") {
      const film = movieResult.parse(row);
      return [fromMovie(film, film.genre_ids)];
    }
    if (row.media_type === "tv") {
      const series = tvResult.parse(row);
      return [fromTv(series, series.genre_ids)];
    }
    return [];
  });
}

const image = z.object({
  file_path: z.string(),
  iso_639_1: z.string().nullable(),
  vote_average: z.number(),
  vote_count: z.number(),
  width: z.number(),
});
const named = z.array(z.object({ name: z.string() }));
const extras = {
  genres: z.array(z.object({ id: z.number() })),
  vote_average: z.number(),
  backdrop_path: picture,
  external_ids: z.object({ imdb_id: z.string().nullish() }),
  images: z.object({ posters: z.array(image) }),
  videos: z.object({
    results: z.array(z.object({
      key: z.string(), site: z.string(), type: z.string(),
      official: z.boolean().nullish(), published_at: z.string().nullish(),
    })),
  }),
};
const movieDetails = z.object({
  ...shared, ...movieNames, ...extras,
  runtime: z.number().nullish(),
  keywords: z.object({ keywords: named }),
});
const tvDetails = z.object({
  ...shared, ...tvNames, ...extras,
  episode_run_time: z.array(z.number()).default([]),
  last_episode_to_air: z.object({ runtime: z.number().nullish() }).nullish(),
  seasons: z.array(z.object({ season_number: z.number(), episode_count: z.number() })),
  keywords: z.object({ results: named }),
});

/** The best poster TMDB marks as having no language, which means no words on it. */
function cleanPoster(posters: z.infer<typeof image>[]): string | null {
  const best = posters
    .filter((poster) => poster.iso_639_1 === null && poster.width >= 780)
    .sort((a, b) => b.vote_average * Math.min(b.vote_count, 5) - a.vote_average * Math.min(a.vote_count, 5))[0];
  return best ? art + best.file_path : null;
}

type Video = z.infer<typeof extras.videos>["results"][number];
function trailer(videos: Video[]): string | null {
  const rank = (video: Video) => (video.type === "Trailer" ? 2 : 0) + (video.official ? 1 : 0);
  const best = videos
    .filter((video) => video.site === "YouTube" && (video.type === "Trailer" || video.type === "Teaser"))
    .sort((a, b) => rank(b) - rank(a) || (b.published_at ?? "").localeCompare(a.published_at ?? ""))[0];
  return best?.key ?? null;
}

const minutes = (value: number | null | undefined) => (value && value > 0 ? value : null);

function details(row: z.infer<typeof movieDetails> | z.infer<typeof tvDetails>) {
  const imdbId = row.external_ids.imdb_id ?? "";
  return {
    imdbId: /^tt\d{5,12}$/.test(imdbId) ? imdbId : null,
    tmdbRating: row.vote_count > 0 ? Math.round(row.vote_average * 10) / 10 : null,
    platforms: [],
    cleanPosterUrl: cleanPoster(row.images.posters),
    backdropUrl: row.backdrop_path,
    trailerKey: trailer(row.videos.results),
  };
}

export async function tmdbDetails(source: "movie" | "tv", id: number): Promise<FoundDetails> {
  const reply = await ask(`/${source}/${id}`, {
    append_to_response: "external_ids,keywords,images,videos",
    include_image_language: "en,null",
  });
  if (source === "movie") {
    const row = movieDetails.parse(reply);
    return {
      ...fromMovie(row, row.genres.map((genre) => genre.id)),
      ...details(row),
      releaseDate: row.release_date,
      runtimeMin: minutes(row.runtime),
      seasonEpisodes: [],
      keywords: row.keywords.keywords.map(({ name }) => name),
    };
  }
  const row = tvDetails.parse(reply);
  return {
    ...fromTv(row, row.genres.map((genre) => genre.id)),
    ...details(row),
    releaseDate: row.first_air_date,
    runtimeMin: minutes(row.episode_run_time[0]) ?? minutes(row.last_episode_to_air?.runtime),
    // Season 0 holds specials.
    seasonEpisodes: row.seasons
      .filter(({ season_number, episode_count }) => season_number > 0 && episode_count > 0)
      .sort((a, b) => a.season_number - b.season_number)
      .map(({ episode_count }) => episode_count),
    keywords: row.keywords.results.map(({ name }) => name),
  };
}
