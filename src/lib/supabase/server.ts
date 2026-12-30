import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { supabaseKeys } from "./keys";

/** Acts as the person signed in, within the database's access rules. A new one for each request. */
export async function createClient() {
  const store = await cookies();
  // Supabase compares the session with the time, so nothing after this may be prepared ahead.
  await io();
  return createServerClient(...supabaseKeys(), {
    cookies: {
      getAll: () => store.getAll(),
      setAll(changed) {
        try {
          for (const { name, value, options } of changed) store.set(name, value, options);
        } catch {
          // A page cannot set cookies. The proxy has already refreshed the session.
        }
      },
    },
  });
}

/** The id of the person signed in, with the token's signature checked, or null. */
export async function signedInId(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<string | null> {
  const { data } = await supabase.auth.getClaims();
  return data?.claims.sub ?? null;
}
