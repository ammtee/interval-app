import type { SupabaseClient } from "@supabase/supabase-js";
import { imdbRatings } from "../imdb/ratings.ts";
import { fewAtOnce } from "./few-at-once.ts";

/** Puts today's IMDb ratings on the titles we have. */
export async function updateRatings(db: SupabaseClient, deadline?: number) {
  const { data, error } = await db
    .from("titles").select("id, imdb_id, imdb_rating, imdb_votes").not("imdb_id", "is", null).is("deleted_at", null);
  if (error) throw new Error(`The titles did not load: ${error.message}`);

  const ratings = await imdbRatings(new Set(data.map((row) => row.imdb_id as string)));
  const changed = data.filter((row) => {
    const now = ratings.get(row.imdb_id);
    return now && (now.rating !== row.imdb_rating || now.votes !== row.imdb_votes);
  });
  const { done, failed } = await fewAtOnce(changed, 8, async (row) => {
    const { rating, votes } = ratings.get(row.imdb_id)!;
    const saved = await db.from("titles").update({ imdb_rating: rating, imdb_votes: votes }).eq("id", row.id);
    if (saved.error) throw new Error(saved.error.message);
  }, deadline);
  return { titles: data.length, rated: ratings.size, done, failed };
}
