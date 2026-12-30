"use client";

import type { ReactNode } from "react";
import { away, IgdbCredit, TmdbCredit } from "@/components/credits/credits";
import { useList } from "@/components/list/list-provider";
import { BackLink } from "@/components/nav/back-link";
import { quietButton } from "@/components/ui/button";
import { signOut } from "@/lib/supabase/sign-in";
import { EndSharing } from "./end-sharing";
import { Section } from "./parts";
import { PartnerFields } from "./partner-fields";

function Credits() {
  return (
    <section className="mt-9 border-t border-line pt-6">
      <h2 className="type-display mb-3 text-21">Credits</h2>
      <div className="flex flex-col gap-6 text-14 text-soft">
        <TmdbCredit />
        {/* Their wording too. Only the two of you see IMDb's ratings, so friends are not shown this. */}
        <p>
          Ratings: Information courtesy of IMDb{" "}
          <span className="whitespace-nowrap">
            (
            <a href="https://www.imdb.com" target="_blank" rel="noreferrer" className={away}>
              https://www.imdb.com
            </a>
            ).
          </span>{" "}
          Used with permission.
        </p>
        <IgdbCredit />
      </div>
    </section>
  );
}

/** Only what works so far. Reminders are at /review/settings, and join in phase 6. */
export function Settings({ account, children }: { account: boolean; children: ReactNode }) {
  const { partner, changePartner, partnerResets } = useList();
  return (
    <main className="narrow-page min-h-svh px-gutter pb-12">
      <div className="-mr-3 flex items-center justify-between pt-[calc(22px+env(safe-area-inset-top))]">
        <h1 className="type-display text-32">Settings</h1>
        <BackLink close fallback="/" />
      </div>
      <Section title="The two of you">
        <PartnerFields key={partnerResets} partner={partner} onChange={changePartner} />
        <EndSharing />
      </Section>
      {children}
      <Credits />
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
