"use client";

import { useList } from "@/components/list/list-provider";
import { BackLink } from "@/components/nav/back-link";
import { PartnerFields } from "./partner-fields";

/** Only what works so far. The full design is at /review/settings, and joins phase by phase. */
export function Settings() {
  const { partner, changePartner } = useList();
  return (
    <main className="narrow-page min-h-svh px-gutter pb-12">
      <div className="-mr-3 flex items-center justify-between pt-[calc(22px+env(safe-area-inset-top))]">
        <h1 className="type-display text-32">Settings</h1>
        <BackLink close fallback="/" />
      </div>
      <section className="mt-9">
        <h2 className="type-display mb-3 text-21">The two of you</h2>
        <PartnerFields partner={partner} onChange={changePartner} />
      </section>
    </main>
  );
}
