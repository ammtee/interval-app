import "server-only";
import { redirect } from "next/navigation";
import { z } from "zod";
import { partnerSchema } from "@/lib/domain/from-rows";
import type { Partner } from "@/lib/domain/partner";
import { dayOf } from "@/lib/domain/release";
import type { SwipeRound } from "@/lib/domain/swipe";
import type { Title } from "@/lib/domain/title";
import { createClient, signedInId } from "@/lib/supabase/server";
import { readPeople, readTitles } from "./read-list";
import { readRound } from "./swipe";

/** Everything the app shows, or null for someone who still has to open an invite. */
export async function loadList(): Promise<{
  id: string;
  titles: Title[];
  partner: Partner;
  joined: boolean;
  /** Whether this person made the list, and may share it. */
  owner: boolean;
  today: string;
  round: SwipeRound | null;
  openedAt: number;
} | null> {
  const supabase = await createClient();
  const me = await signedInId(supabase);
  if (!me) redirect("/sign-in");

  // The owner's first visit makes the list. Two tabs at once still make one.
  const opened = await supabase.rpc("open_list");
  if (opened.error) throw new Error(`The list did not open: ${opened.error.message}`);
  if (opened.data === null) return null;

  const list = z.uuid().parse(opened.data);
  const [titles, profile, people, owned, round] = await Promise.all([
    readTitles(supabase, me),
    supabase.from("profiles").select("partner_label, partner_pronoun").eq("id", me).single(),
    readPeople(supabase),
    supabase.from("lists").select("id").eq("owner_id", me),
    readRound(supabase, me),
  ]);
  if (owned.error) throw new Error(`The list did not load: ${owned.error.message}`);
  if (profile.error) throw new Error(`The profile did not load: ${profile.error.message}`);

  return {
    id: list,
    titles,
    partner: partnerSchema.parse({
      label: profile.data.partner_label,
      pronoun: profile.data.partner_pronoun,
    }),
    joined: people > 1,
    owner: owned.data.length > 0,
    today: dayOf(Date.now()),
    round,
    openedAt: Date.now(),
  };
}

/** Only the name, for the browser's tab. */
export async function loadTitleName(id: string): Promise<string | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("titles").select("title").eq("id", id).maybeSingle();
  return data?.title ?? null;
}
