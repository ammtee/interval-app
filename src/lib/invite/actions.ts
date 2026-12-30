"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sampleMode } from "@/lib/sample-mode";
import { googleAddress } from "@/lib/supabase/google";
import { createClient, signedInId } from "@/lib/supabase/server";
import { acceptInvite, inviteCookie, inviteToken, type InviteProblem } from "./accept";

/**
 * Joins at once if somebody is signed in, and by way of Google if not. Without a token it goes on
 * with the one from a moment ago. Returns only when something is in the way.
 */
export async function join(token: string | null): Promise<InviteProblem> {
  if (sampleMode) redirect("/?joined");
  const store = await cookies();
  const checked = inviteToken.safeParse(token ?? store.get(inviteCookie.name)?.value);
  if (!checked.success) return "ended";

  const supabase = await createClient();
  if (await signedInId(supabase)) {
    const problem = await acceptInvite(supabase, checked.data);
    if (problem) return problem;
    store.delete(inviteCookie.name);
    redirect("/?joined");
  }
  store.set(inviteCookie.name, checked.data, inviteCookie.options);
  const address = await googleAddress(supabase);
  if (!address) return "google";
  redirect(address);
}
