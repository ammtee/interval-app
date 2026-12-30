import "server-only";
import { redirect } from "next/navigation";
import { z } from "zod";
import { partnerSchema, titleColumns, titlesFromRows } from "@/lib/domain/from-rows";
import type { Partner } from "@/lib/domain/partner";
import { dayOf } from "@/lib/domain/release";
import type { Title } from "@/lib/domain/title";
import { createClient, signedInId } from "@/lib/supabase/server";

/** Everything the app shows, or null for someone who still has to open an invite. */
export async function loadList(): Promise<{
  titles: Title[];
  partner: Partner;
  joined: boolean;
  today: string;
} | null> {
  const supabase = await createClient();
  const me = await signedInId(supabase);
  if (!me) redirect("/sign-in");

  // The owner's first visit makes the list. Two tabs at once still make one.
  const opened = await supabase.rpc("open_list");
  if (opened.error) throw new Error(`The list did not open: ${opened.error.message}`);
  if (opened.data === null) return null;

  const list = z.uuid().parse(opened.data);
  const [titles, profile, members] = await Promise.all([
    supabase
      .from("titles")
      .select(titleColumns)
      .eq("list_id", list)
      .neq("kind", "unsorted")
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("partner_label, partner_pronoun").eq("id", me).single(),
    supabase.from("list_members").select("user_id").eq("list_id", list),
  ]);
  if (titles.error) throw new Error(`The titles did not load: ${titles.error.message}`);
  if (profile.error) throw new Error(`The profile did not load: ${profile.error.message}`);
  if (members.error) throw new Error(`The members did not load: ${members.error.message}`);

  return {
    titles: titlesFromRows(titles.data, me),
    partner: partnerSchema.parse({
      label: profile.data.partner_label,
      pronoun: profile.data.partner_pronoun,
    }),
    joined: members.data.length > 1,
    today: dayOf(Date.now()),
  };
}

/** Only the name, for the browser's tab. */
export async function loadTitleName(id: string): Promise<string | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("titles").select("title").eq("id", id).maybeSingle();
  return data?.title ?? null;
}
