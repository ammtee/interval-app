"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { useList } from "@/components/list/list-provider";
import { BackLink } from "@/components/nav/back-link";
import { quietButton } from "@/components/ui/button";
import { signOut } from "@/lib/supabase/sign-in";
import { Section } from "./parts";
import { PartnerFields } from "./partner-fields";

const away =
  "relative inline-block font-medium text-ink underline underline-offset-3 before:absolute before:-inset-x-2 before:-inset-y-3";

/** Asked for by the services themselves. The wording is theirs, so it stays as it is. */
function Credits() {
  return (
    <section className="mt-9 border-t border-line pt-6">
      <h2 className="type-display mb-3 text-21">Credits</h2>
      <div className="flex flex-col gap-6 text-14 text-soft">
        <div>
          {/* Their approved logo, unchanged, and smaller than our own name. */}
          <Image src="/credits/tmdb.svg" alt="TMDB" width={92} height={12} unoptimized className="mb-2.5" />
          <p>
            Films and series: this application uses TMDB and the TMDB APIs but is not endorsed,
            certified, or otherwise approved by TMDB.
          </p>
        </div>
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
        <p>
          Games: details and covers from{" "}
          <a href="https://www.igdb.com" target="_blank" rel="noreferrer" className={away}>
            IGDB.com
          </a>
          .
        </p>
      </div>
    </section>
  );
}

/** Only what works so far. The full design is at /review/settings, and joins phase by phase. */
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
