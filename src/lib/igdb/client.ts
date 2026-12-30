import { z } from "zod";
import type { Found, FoundDetails } from "../domain/found.ts";

/* Server only. Also run by scripts/import.ts, so it cannot import "server-only". */

const art = "https://images.igdb.com/igdb/image/upload/t_cover_big_2x";
/** IGDB allows 4 requests a second. */
const gapMs = 260;

let token: { value: string; until: number } | null = null;
let nextTurn = 0;

async function turn(): Promise<void> {
  const now = Date.now();
  const mine = Math.max(now, nextTurn);
  nextTurn = mine + gapMs;
  if (mine > now) await new Promise((resolve) => setTimeout(resolve, mine - now));
}

function keys(): [id: string, secret: string] {
  const id = process.env.TWITCH_CLIENT_ID;
  const secret = process.env.TWITCH_CLIENT_SECRET;
  if (!id) throw new Error("TWITCH_CLIENT_ID is missing from .env.local");
  if (!secret) throw new Error("TWITCH_CLIENT_SECRET is missing from .env.local");
  return [id, secret];
}

async function signIn(): Promise<string> {
  if (token && token.until > Date.now()) return token.value;
  const [client_id, client_secret] = keys();
  const reply = await fetch("https://id.twitch.tv/oauth2/token", {
    method: "POST",
    body: new URLSearchParams({ client_id, client_secret, grant_type: "client_credentials" }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!reply.ok) throw new Error(`Twitch replied ${reply.status}`);
  const { access_token, expires_in } = z
    .object({ access_token: z.string(), expires_in: z.number() })
    .parse(await reply.json());
  token = { value: access_token, until: Date.now() + (expires_in - 300) * 1000 };
  return access_token;
}

async function ask(query: string): Promise<unknown> {
  for (let tries = 1; ; tries += 1) {
    const bearer = await signIn();
    await turn();
    const reply = await fetch("https://api.igdb.com/v4/games", {
      method: "POST",
      headers: { "Client-ID": keys()[0], Authorization: `Bearer ${bearer}` },
      body: query,
      signal: AbortSignal.timeout(10_000),
    });
    if (reply.ok) return reply.json();
    if (reply.status === 401) token = null;
    if (tries === 3 || (reply.status !== 401 && reply.status !== 429 && reply.status < 500)) {
      throw new Error(`IGDB replied ${reply.status}`);
    }
  }
}

const games = z.array(z.object({
  id: z.number().int(),
  name: z.string(),
  first_release_date: z.number().nullish(),
  cover: z.object({ image_id: z.string() }).nullish(),
  genres: z.array(z.number()).default([]),
  themes: z.array(z.number()).default([]),
  summary: z.string().nullish(),
  total_rating_count: z.number().nullish(),
  platforms: z.array(z.object({ name: z.string(), abbreviation: z.string().nullish() })).default([]),
  videos: z.array(z.object({ name: z.string().nullish(), video_id: z.string() })).default([]),
  keywords: z.array(z.object({ name: z.string() })).default([]),
}));
type Game = z.infer<typeof games>[number];

/** Themes share numbers with genres, so they are moved out of the way. */
export const themeOffset = 1000;

const day = (game: Game) =>
  game.first_release_date ? new Date(game.first_release_date * 1000).toISOString().slice(0, 10) : null;

function toFound(game: Game): Found {
  const released = day(game);
  return {
    source: "game", sourceId: game.id, kind: "game",
    title: game.name, originalTitle: null,
    year: released ? Number(released.slice(0, 4)) : null,
    language: null,
    genreIds: [...game.genres, ...game.themes.map((theme) => theme + themeOffset)],
    posterUrl: game.cover ? `${art}/${game.cover.image_id}.jpg` : null,
    overview: game.summary?.trim() || null,
    votes: game.total_rating_count ?? 0,
  };
}

const fields =
  "fields name, first_release_date, cover.image_id, genres, themes, summary, total_rating_count, platforms.name, platforms.abbreviation, videos.name, videos.video_id;";
/* Games, standalone expansions, remakes, remasters, expanded games and ports. Not bundles, mods, or special editions. */
const real = "game_type = (0, 4, 8, 9, 10, 11) & version_parent = null";

export async function searchGames(query: string): Promise<Found[]> {
  const words = query.replace(/["\\;]/g, " ").trim();
  if (!words) return [];
  // The plain search can miss the game whose name is exactly this, such as Portal from 2007.
  const [exact, loose] = await Promise.all([
    ask(`${fields} where name ~ "${words}" & ${real}; sort total_rating_count desc; limit 10;`),
    ask(`search "${words}"; ${fields} where ${real}; limit 20;`),
  ]);
  const seen = new Map<number, Found>();
  for (const game of [...games.parse(exact), ...games.parse(loose)]) {
    if (!seen.has(game.id)) seen.set(game.id, toFound(game));
  }
  return [...seen.values()];
}

export async function gameDetails(id: number): Promise<FoundDetails> {
  const [game] = games.parse(await ask(`${fields.replace(";", ", keywords.name;")} where id = ${id}; limit 1;`));
  if (!game) throw new Error("IGDB does not have that game");
  const trailer = game.videos.find(({ name }) => /trailer/i.test(name ?? "")) ?? game.videos[0];
  return {
    ...toFound(game),
    releaseDate: day(game),
    imdbId: null,
    tmdbRating: null,
    runtimeMin: null,
    seasonEpisodes: [],
    platforms: [...new Set(game.platforms.map(({ name, abbreviation }) => abbreviation ?? name))],
    cleanPosterUrl: null,
    backdropUrl: null,
    trailerKey: trailer?.video_id ?? null,
    keywords: game.keywords.map(({ name }) => name),
  };
}
