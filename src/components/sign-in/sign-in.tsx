import type { ReactNode } from "react";
import { TwoBars } from "@/components/ui/two-bars";
import { signInWithGoogle } from "@/lib/supabase/sign-in";
import { GoogleButton } from "./google-button";
import { Welcome } from "./welcome";

/** The line under the button is passed in, because only the address knows if sign-in failed. */
export function SignIn({ children }: { children: ReactNode }) {
  return (
    <Welcome>
      <TwoBars you partner label="" className="h-16.5 w-13.5" />
      <h1 className="type-display mt-4 text-60">Interval</h1>
      <p className="mt-3 max-w-80 text-16 text-on-tint">
        One list for the two of you. Pick something for tonight, wherever you both are.
      </p>
      <form action={signInWithGoogle} className="mt-8">
        <GoogleButton />
      </form>
      {children}
    </Welcome>
  );
}

export function SignInNote({ problem = false }: { problem?: boolean }) {
  return (
    <p role="status" className={`mt-4 text-14 ${problem ? "text-ink" : "text-soft"}`}>
      {problem
        ? "Google did not sign you in. Nothing was changed. Try again."
        : "Only the two of you can change the list."}
    </p>
  );
}
