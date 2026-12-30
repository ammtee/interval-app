import "server-only";
import { createClient, signedInId } from "@/lib/supabase/server";

export type Sharing = {
  /** When the invite that is waiting ends. Null when there is none. */
  inviteUntil: number | null;
  /** The end of the friends' address. Null while it is off. */
  slug: string | null;
};

type Client = Awaited<ReturnType<typeof createClient>>;

/** The list this person owns. Null for the other person, who cannot share it. */
export async function ownList(db: Client): Promise<{ id: string; slug: string | null } | null> {
  const me = await signedInId(db);
  if (!me) return null;
  const { data, error } = await db
    .from("lists").select("id, public_slug").eq("owner_id", me).maybeSingle();
  if (error) throw new Error(`The list did not load: ${error.message}`);
  return data && { id: data.id, slug: data.public_slug };
}

export async function waitingInvite(db: Client): Promise<{ token: string; until: number } | null> {
  const { data, error } = await db
    .from("invites")
    .select("token, expires_at")
    .is("accepted_at", null)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`The invite did not load: ${error.message}`);
  return data && { token: data.token, until: Date.parse(data.expires_at) };
}

export async function loadSharing(): Promise<Sharing | null> {
  const db = await createClient();
  const list = await ownList(db);
  if (!list) return null;
  return { inviteUntil: (await waitingInvite(db))?.until ?? null, slug: list.slug };
}
