"use server";

import { redirect } from "next/navigation";
import { sampleMode } from "@/lib/sample-mode";
import { createClient } from "./server";

export async function signInWithGoogle() {
  if (sampleMode) redirect("/");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: new URL("/auth/callback", process.env.NEXT_PUBLIC_SITE_URL).href,
      // Two people may share a laptop, so Google always asks which account.
      queryParams: { prompt: "select_account" },
    },
  });
  redirect(error ? "/sign-in?problem=1" : data.url);
}

/** Only on this device. */
export async function signOut() {
  if (sampleMode) redirect("/sign-in");
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/sign-in");
}
