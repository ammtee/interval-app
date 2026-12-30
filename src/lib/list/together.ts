import "server-only";
import { z } from "zod";
import { isOver, shownState, type Session } from "@/lib/domain/session";
import type { TogetherRequest } from "@/lib/domain/together-request";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

const time = z.iso.datetime({ offset: true }).transform((value) => Date.parse(value));
const sessionRow = z.object({
  id: z.uuid(),
  title_id: z.uuid(),
  state: z.enum(["lobby", "playing", "paused"]),
  position_ms: z.number().int().nonnegative(),
  starts_at: time.nullable(),
  created_at: time,
  titles: z.object({ runtime_min: z.number().nullable() }).nullable(),
});

/** The session that is open on this person's list, or null. The access rules return no other list's. */
export async function readSession(db: Client): Promise<Session | null> {
  const { data, error } = await db
    .from("watch_sessions")
    .select("id, title_id, state, position_ms, starts_at, created_at, titles(runtime_min)")
    .neq("state", "ended")
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`The session did not load: ${error.message}`);
  if (data === null) return null;
  const row = sessionRow.parse(data);
  const session: Session = {
    id: row.id, titleId: row.title_id, state: row.state,
    positionMs: row.position_ms, startsAt: row.starts_at, createdAt: row.created_at,
  };
  // Hours matter here, not milliseconds, so this server's clock will do.
  return isOver(session, row.titles?.runtime_min ?? null, Date.now()) ? null : session;
}

/** Does one thing, and answers with how things are then. */
export async function changeSession(db: Client, asked: TogetherRequest): Promise<Session | null> {
  const now = await readSession(db);
  if (asked.type === "join") {
    // Another title's lobby gives way. A film that is under way is asked about first.
    if (now && !asked.fresh && (now.titleId === asked.title || shownState(now) !== "lobby")) return now;
    const { error } = await db.rpc("start_session", { target: asked.title });
    // Both of you opened it at the same moment, and the other one's came first.
    if (error && error.code !== "23505") throw new Error(error.message);
    return readSession(db);
  }
  // Ended, or taken over by another. Say so instead of failing.
  if (now?.id !== asked.session) return now;
  if (asked.type !== "end" && shownState(now) !== asked.from) return now;
  const { error } = await db.rpc("control_session", { session: asked.session, action: asked.type });
  if (error) throw new Error(error.message);
  return readSession(db);
}
