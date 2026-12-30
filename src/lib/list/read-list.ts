import "server-only";
import { titleColumns, titlesFromRows } from "@/lib/domain/from-rows";
import type { Title } from "@/lib/domain/title";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

/** What GET /api/list answers. */
export type ListReply = {
  /** All of them, or only the ones asked for. A title that is missing is no longer on the list. */
  titles: Title[];
  joined: boolean;
};

/**
 * The titles, newest first, as seen by one person. A person is on one list, and the access rules
 * return nothing from any other.
 */
export async function readTitles(db: Client, me: string, ids?: string[]): Promise<Title[]> {
  const all = db
    .from("titles")
    .select(titleColumns)
    .neq("kind", "unsorted")
    .is("deleted_at", null)
    .order("created_at", { ascending: false });
  const { data, error } = await (ids ? all.in("id", ids) : all);
  if (error) throw new Error(`The titles did not load: ${error.message}`);
  return titlesFromRows(data, me);
}

/** Whether both people are on the list. */
export async function readJoined(db: Client): Promise<boolean> {
  const { data, error } = await db.from("list_members").select("user_id");
  if (error) throw new Error(`The members did not load: ${error.message}`);
  return data.length > 1;
}
