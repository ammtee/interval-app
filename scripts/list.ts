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

/** Runs the work a few at a time, and says how many went wrong. */
export async function fewAtOnce<Item>(items: Item[], atOnce: number, work: (item: Item) => Promise<void>): Promise<number> {
  let next = 0;
  let failed = 0;
  await Promise.all(Array.from({ length: atOnce }, async () => {
    while (next < items.length) {
      const item = items[next++];
      await work(item).catch((error: Error) => {
        failed += 1;
        console.error("Failed:", error.message);
      });
    }
  }));
  return failed;
}
