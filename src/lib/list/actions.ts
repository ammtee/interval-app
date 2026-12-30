"use server";

import { partnerSchema } from "@/lib/domain/from-rows";
import type { Partner } from "@/lib/domain/partner";
import { sampleMode } from "@/lib/sample-mode";
import { createClient, signedInId } from "@/lib/supabase/server";

/** Saves what this person calls the other one. False when nothing was saved. */
export async function savePartner(partner: Partner): Promise<boolean> {
  if (sampleMode) return true;
  const checked = partnerSchema.safeParse(partner);
  if (!checked.success) return false;
  const supabase = await createClient();
  const me = await signedInId(supabase);
  if (!me) return false;
  const { label, pronoun } = checked.data;
  const { data, error } = await supabase
    .from("profiles")
    .update({ partner_label: label, partner_pronoun: pronoun })
    .eq("id", me)
    .select("id");
  return !error && data.length === 1;
}
