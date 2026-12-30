"use server";

import { redirect } from "next/navigation";
import { sampleMode } from "@/lib/sample-mode";
import { googleAddress } from "./google";
import { createClient } from "./server";

export async function signInWithGoogle() {
  if (sampleMode) redirect("/");
  const supabase = await createClient();
  redirect((await googleAddress(supabase)) ?? "/sign-in?problem=1");
}

/** Only on this device. */
export async function signOut() {
  if (sampleMode) redirect("/sign-in");
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/sign-in");
}
