import "server-only";
import type { createClient } from "./server";

/** Where to send somebody to sign in with Google, or null when Supabase does not say. */
export async function googleAddress(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<string | null> {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: new URL("/auth/callback", process.env.NEXT_PUBLIC_SITE_URL).href,
      // Two people may share a laptop, so Google always asks which account.
      queryParams: { prompt: "select_account" },
    },
  });
  return error ? null : data.url;
}
