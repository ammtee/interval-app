import { Message } from "@/components/states/message";
import { outlineButton } from "@/components/ui/button";
import { signOut } from "@/lib/supabase/sign-in";

/** Signed in, but not on a list. */
export function NoList() {
  return (
    <Message
      title="Open your invite"
      action={
        <form action={signOut}>
          <button type="submit" className={outlineButton}>
            Sign out
          </button>
        </form>
      }
    >
      You are signed in, but not on a list yet. Open the invite link you were sent, and you will
      join it.
    </Message>
  );
}
