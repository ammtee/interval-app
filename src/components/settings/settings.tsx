"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useList } from "@/components/list/list-provider";
import { BackLink } from "@/components/nav/back-link";
import { quietButton } from "@/components/ui/button";
import { EndSharing } from "./end-sharing";
import { Section } from "./parts";
import { PartnerFields } from "./partner-fields";
import { Reminders } from "./reminders";
import { signOutHere } from "./sign-out";

export function Settings({ account, pushKey, children }: {
  account: boolean;
  /** Lets the browser know who may send it reminders. */
  pushKey: string;
  children: ReactNode;
}) {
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
      <Reminders pushKey={pushKey} />
      <Link href="/credits" className="mt-9 flex min-h-13 items-center justify-between border-t border-line text-15 font-semibold">
        Credits
        <span className="text-14 font-normal text-soft">TMDB, IMDb and IGDB</span>
      </Link>
      {account && (
        <form action={signOutHere} className="border-t border-line pt-1.5">
          <button type="submit" className={quietButton}>
            Sign out
          </button>
        </form>
      )}
    </main>
  );
}
