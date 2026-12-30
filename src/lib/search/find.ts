import "server-only";
import { cacheLife } from "next/cache";
import { foundKey, type Found } from "@/lib/domain/found";
import { blend, type SearchReply, type SearchResult } from "@/lib/domain/search";
import { genreFor, regionFor } from "@/lib/domain/suggest";
import { searchGames } from "@/lib/igdb/client";
import { searchTmdb } from "@/lib/tmdb/client";

async function screen(query: string): Promise<Found[]> {
  "use cache";
  cacheLife("days");
  return searchTmdb(query);
}

async function games(query: string): Promise<Found[]> {
  "use cache";
  cacheLife("days");
  return searchGames(query);
}

const toResult = (found: Found): SearchResult => ({
  id: foundKey(found),
  title: found.title,
  kind: found.kind,
  region: regionFor(found),
  genre: genreFor(found),
  releaseYear: found.year,
  posterUrl: found.posterUrl,
  tint: null,
});

/** One slow service should not hold up the other. Its answer is still kept for the next search. */
export const mostWaitMs = 3000;

function inTime<Reply>(reply: Promise<Reply>, name: string): Promise<Reply> {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<never>((_, refuse) => {
    timer = setTimeout(() => refuse(new Error(`${name} took too long`)), mostWaitMs);
  });
  return Promise.race([reply, late]).finally(() => clearTimeout(timer));
}

/** Both at once. Null only when neither answered in time. */
export async function find(query: string): Promise<SearchReply | null> {
  const [films, played] = await Promise.allSettled([
    inTime(screen(query), "TMDB"),
    inTime(games(query), "IGDB"),
  ]);
  for (const reply of [films, played]) {
    if (reply.status === "rejected") console.error("A search failed:", (reply.reason as Error)?.message);
  }
  if (films.status === "rejected" && played.status === "rejected") return null;
  const some = (reply: PromiseSettledResult<Found[]>) =>
    reply.status === "fulfilled" ? reply.value.map(toResult) : [];
  return {
    results: blend(query, some(films), some(played)),
    missing: films.status === "rejected" ? "screen" : played.status === "rejected" ? "games" : null,
  };
}
