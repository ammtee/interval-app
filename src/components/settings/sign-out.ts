import { stopReminders } from "@/lib/push/this-device";
import { signOut } from "@/lib/supabase/sign-in";

/** Reminders end first, while the server still knows whose device this is. */
export async function signOutHere() {
  await stopReminders().catch(() => {});
  await signOut();
}
