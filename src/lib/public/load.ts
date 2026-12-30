import "server-only";
import { createClient } from "@supabase/supabase-js";
import { connection } from "next/server";
import { sampleMode } from "@/lib/sample-mode";
import { samplePublicTitles } from "@/lib/sample/public";
import { supabaseKeys } from "@/lib/supabase/keys";
import { publicTitles, slugRule, type PublicTitle } from "./titles";

/**
 * What a friend may see, or null when the link is wrong, replaced or turned off. It asks as nobody:
 * no session is read, even when one of the two of you opens it. Asked anew each time, so turning
 * the link off works at once.
 */
export async function loadPublicTitles(slug: string): Promise<PublicTitle[] | null> {
  await connection();
  if (sampleMode) return slug === "sample-link-for-friends" ? samplePublicTitles : null;
  if (!slugRule.test(slug)) return null;
  const visitor = createClient(...supabaseKeys(), {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data, error } = await visitor.rpc("get_public_list", { slug });
  // Never the slug.
  if (error) throw new Error(`The friends' page did not load: ${error.code}`);
  // An empty list and a wrong link look the same from here. Both say there is nothing to see.
  return data.length === 0 ? null : publicTitles(data);
}
