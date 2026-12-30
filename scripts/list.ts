import { createClient } from "@supabase/supabase-js";

/** Past the access rules, for the owner's own scripts only. Never used for a request from a user. */
export function openList() {
  const need = (name: string): string => {
    const value = process.env[name];
    if (value) return value;
    console.error(`${name} is missing from .env.local`);
    process.exit(1);
  };
  return createClient(need("NEXT_PUBLIC_SUPABASE_URL"), need("SUPABASE_SECRET_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
