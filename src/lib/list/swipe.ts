import "server-only";
import { z } from "zod";
import type { SwipeRound } from "@/lib/domain/swipe";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

const roundRow = z.object({
  id: z.uuid(),
  title_ids: z.array(z.uuid()),
  created_at: z.iso.datetime({ offset: true }).transform((value) => Date.parse(value)),
});
const votes = z.array(z.object({ title_id: z.uuid(), yes: z.boolean() }));

/** Older than this, a pile is forgotten, and so is a match nobody came back for. */
const keptMs = 7 * 24 * 60 * 60 * 1000;

/**
 * The newest pile, with this person's own answers. The access rules return no others, and
 * swipe_matches gives only titles that both said yes to.
 */
export async function readRound(db: Client, me: string): Promise<SwipeRound | null> {
  const newest = await db
    .from("swipe_rounds")
    .select("id, title_ids, created_at")
    .gt("created_at", new Date(Date.now() - keptMs).toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (newest.error) throw new Error(`The swipe night did not load: ${newest.error.message}`);
  if (!newest.data) return null;
  const { id, title_ids, created_at } = roundRow.parse(newest.data);

  const [mine, both] = await Promise.all([
    db.from("swipe_votes").select("title_id, yes").eq("round_id", id).eq("user_id", me),
    db.rpc("swipe_matches", { round: id }),
  ]);
  if (mine.error) throw new Error(`Your answers did not load: ${mine.error.message}`);
  if (both.error) throw new Error(`The matches did not load: ${both.error.message}`);
  const matched = new Set(z.array(z.uuid()).parse(both.data));
  return {
    id,
    titleIds: title_ids,
    startedAt: created_at,
    answers: Object.fromEntries(votes.parse(mine.data).map(({ title_id, yes }) => [title_id, yes])),
    // In the pile's own order, so nothing shows who answered when.
    matched: title_ids.filter((title) => matched.has(title)),
  };
}
