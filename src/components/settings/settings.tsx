"use client";

import { useList } from "@/components/list/list-provider";
import { BackLink } from "@/components/nav/back-link";
import { quietButton } from "@/components/ui/button";
import { signOut } from "@/lib/supabase/sign-in";
import { PartnerFields } from "./partner-fields";

/** Only what works so far. The full design is at /review/settings, and joins phase by phase. */
export function Settings({ account }: { account: boolean }) {
  const { partner, changePartner, partnerResets } = useList();
  return (
    <main className="narrow-page min-h-svh px-gutter pb-12">
      <div className="-mr-3 flex items-center justify-between pt-[calc(22px+env(safe-area-inset-top))]">
        <h1 className="type-display text-32">Settings</h1>
        <BackLink close fallback="/" />
      </div>
      <section className="mt-9">
        <h2 className="type-display mb-3 text-21">The two of you</h2>
        <PartnerFields key={partnerResets} partner={partner} onChange={changePartner} />
      </section>
      {account && (
        <form action={signOut} className="mt-9 border-t border-line pt-1.5">
          <button type="submit" className={quietButton}>
            Sign out
          </button>
        </form>
      )}
    </main>
  );
}
