import { createBrowserClient } from "@supabase/ssr";
import { supabaseKeys } from "./keys";

/**
 * Only for listening to live updates. Lists are read and changed through our own routes, so there
 * is one place that decides what is sent. The same client is returned each time.
 */
export const browserClient = () => createBrowserClient(...supabaseKeys());
