import { z } from "zod";
import { moods } from "./categories";
import { foundKey } from "./found";
import type { Partner } from "./partner";
import type { SeasonProgress } from "./progress";
import type { Title, Wants } from "./title";

/** What is read for each title, with who wants it and how far each person is. */
export const titleColumns =
  "id, title, kind, region, genre, release_year, release_date, release_label, status, finished_at, imdb_rating, runtime_min, season_episodes, platforms, poster_url, clean_poster_url, backdrop_url, tint, moods, moods_suggested, overview, note, created_at, tmdb_type, tmdb_id, igdb_id, wants(user_id, created_at), progress(user_id, season, episode)";

const time = z.iso.datetime({ offset: true }).transform((value) => Date.parse(value));

const titleRow = z.object({
  id: z.uuid(),
  title: z.string(),
  // "unsorted" is left out of the query. The import review settles those in phase 3.
  kind: z.enum(["movie", "series", "game"]),
  region: z.enum(["hollywood", "bollywood", "anime", "international"]).nullable(),
  genre: z.string(),
  release_year: z.number().nullable(),
  release_date: z.string().nullable(),
  release_label: z.string().nullable(),
  status: z.enum(["want", "finished"]),
  finished_at: time.nullable(),
  imdb_rating: z.number().nullable(),
  runtime_min: z.number().nullable(),
  season_episodes: z.array(z.number()),
  platforms: z.array(z.string()),
  poster_url: z.string().nullable(),
  clean_poster_url: z.string().nullable(),
  backdrop_url: z.string().nullable(),
  tint: z.string().nullable(),
  moods: z.array(z.enum(moods)),
  moods_suggested: z.boolean(),
  overview: z.string().nullable(),
  note: z.string().nullable(),
  created_at: time,
  tmdb_type: z.enum(["movie", "tv"]).nullable(),
  tmdb_id: z.number().nullable(),
  igdb_id: z.number().nullable(),
  wants: z.array(z.object({ user_id: z.uuid(), created_at: time })),
  progress: z.array(z.object({ user_id: z.uuid(), season: z.number(), episode: z.number() })),
});
type TitleRow = z.infer<typeof titleRow>;

/** Titles as the app knows them, seen by one person: "you" is whoever holds the phone. */
export function titlesFromRows(rows: unknown, me: string): Title[] {
  return z.array(titleRow).parse(rows).map((row) => toTitle(row, me));
}

function sourceKey({ tmdb_type, tmdb_id, igdb_id }: TitleRow): string | null {
  if (igdb_id !== null) return foundKey({ source: "game", sourceId: igdb_id });
  return tmdb_type && tmdb_id !== null ? foundKey({ source: tmdb_type, sourceId: tmdb_id }) : null;
}

function toTitle(row: TitleRow, me: string): Title {
  const wants: Wants = { you: null, partner: null };
  for (const want of row.wants) wants[want.user_id === me ? "you" : "partner"] = want.created_at;

  const seasons = Math.max(0, ...row.progress.map(({ season }) => season));
  const progress = Array.from({ length: seasons }, (): SeasonProgress => ({ you: 0, partner: 0 }));
  for (const { user_id, season, episode } of row.progress) {
    progress[season - 1][user_id === me ? "you" : "partner"] = episode;
  }

  return {
    id: row.id,
    sourceKey: sourceKey(row),
    title: row.title,
    kind: row.kind,
    region: row.region,
    genre: row.genre,
    releaseYear: row.release_year,
    releaseDate: row.release_date,
    releaseLabel: row.release_label,
    status: row.status,
    finishedAt: row.finished_at,
    imdbRating: row.imdb_rating,
    runtimeMin: row.runtime_min,
    seasonEpisodes: row.season_episodes,
    progress,
    platforms: row.platforms,
    posterUrl: row.poster_url,
    cleanPosterUrl: row.clean_poster_url,
    backdropUrl: row.backdrop_url,
    tint: row.tint,
    moods: row.moods,
    moodsSuggested: row.moods_suggested,
    overview: row.overview,
    note: row.note,
    addedAt: row.created_at,
    wants,
  };
}

/** What a person may call the other one. The database holds the same limits. */
export const partnerSchema = z.object({
  label: z.string().trim().min(1).max(20),
  pronoun: z.enum(["she", "he", "they"]),
}) satisfies z.ZodType<Partner>;
