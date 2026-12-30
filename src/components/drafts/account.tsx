"use client";

import { useState } from "react";
import { Section, Toggle } from "@/components/settings/parts";
import { PartnerFields } from "@/components/settings/partner-fields";
import { mainButton, outlineButton, quietButton } from "@/components/ui/button";
import { CloseIcon } from "@/components/ui/icons";
import type { Partner } from "@/lib/domain/partner";

export function Settings() {
  const [partner, setPartner] = useState<Partner>({ label: "Her", pronoun: "she" });
  const [link, setLink] = useState(true);
  const [reminders, setReminders] = useState(false);
  return (
    <main className="narrow-page px-gutter pb-12">
      <div className="-mr-3 flex items-center justify-between pt-[calc(22px+env(safe-area-inset-top))]">
        <h1 className="type-display text-32">Settings</h1>
        <span className="flex size-12 items-center justify-center">
          <CloseIcon />
        </span>
      </div>

      <Section title="The two of you">
        <PartnerFields partner={partner} onChange={setPartner} />
      </Section>

      <Section title="Invite">
        <p className="text-soft">
          Nobody shares this list with you yet. The link works once, for 7 days.
        </p>
        <button type="button" className={`${mainButton} mt-4 w-full`}>
          Send the invite
        </button>
      </Section>

      <Section title="Friends">
        <Toggle on={link} onChange={setLink} hint="They can look, without notes, wants or IMDb ratings">
          Link to view the list
        </Toggle>
        {link && (
          <div className="mt-3 flex gap-2.5">
            <button type="button" className={`${outlineButton} flex-1`}>
              Copy the link
            </button>
            <button type="button" className={outlineButton}>
              Replace it
            </button>
          </div>
        )}
      </Section>

      <Section title="Reminders">
        <Toggle on={reminders} onChange={setReminders} hint="Once, for each title either of you wants">
          Tell me on release day
        </Toggle>
      </Section>

      <div className="mt-9 border-t border-line pt-1.5">
        <button type="button" className={quietButton}>
          Sign out
        </button>
      </div>
    </main>
  );
}
