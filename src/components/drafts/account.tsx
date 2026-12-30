"use client";

import Image from "next/image";
import { useId, useState, type ReactNode } from "react";
import { Message } from "@/components/states/message";
import { mainButton, outlineButton, quietButton } from "@/components/ui/button";
import { Segments } from "@/components/ui/filters";
import { CloseIcon } from "@/components/ui/icons";
import { TwoBars } from "@/components/ui/two-bars";
import { wantSentence, type Partner } from "@/lib/domain/partner";

/** Artwork above, words below. Sign-in and the invite share it. */
function Welcome({ children }: { children: ReactNode }) {
  return (
    <main className="relative isolate flex min-h-svh flex-col justify-end px-gutter pb-[calc(34px+env(safe-area-inset-bottom))] [--tint:var(--color-ground)] laptop:justify-center laptop:pb-0">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-[69svh] laptop:art-frame">
        <Image src="/sample/klaus.svg" alt="" fill preload unoptimized className="object-cover" />
        <div className="absolute inset-x-0 -bottom-px h-90 bg-linear-to-b from-transparent to-ground laptop:art-melt" />
      </div>
      <div className="laptop:ml-(--art-width) laptop:max-w-110">{children}</div>
    </main>
  );
}

export function SignIn({ problem = false }: { problem?: boolean }) {
  return (
    <Welcome>
      <TwoBars you partner label="" className="h-16.5 w-13.5" />
      <h1 className="type-display mt-4 text-60">Interval</h1>
      <p className="mt-3 max-w-80 text-16 text-on-tint">
        One list for the two of you. Pick something for tonight, wherever you both are.
      </p>
      <button type="button" className={`${mainButton} mt-8 w-full`}>
        Continue with Google
      </button>
      <p role="status" className={`mt-4 text-14 ${problem ? "text-ink" : "text-soft"}`}>
        {problem
          ? "Google did not sign you in. Nothing was changed. Try again."
          : "Only the two of you can change the list."}
      </p>
    </Welcome>
  );
}

export function Invite() {
  return (
    <Welcome>
      <TwoBars you={false} partner label="" className="h-16.5 w-13.5" />
      <h1 className="type-display mt-4 text-46">Share a list for two</h1>
      <p className="mt-3 max-w-80 text-16 text-on-tint">
        You were asked to share a watchlist. You will both add to it, and see what you both want.
      </p>
      <button type="button" className={`${mainButton} mt-8 w-full`}>
        Join with Google
      </button>
      <p className="mt-4 text-14 text-soft">This link works once, for 7 days.</p>
    </Welcome>
  );
}

export function InviteExpired() {
  return (
    <Message title="This invite has ended">
      It was already used, or it is more than 7 days old. Ask for a new one.
    </Message>
  );
}

const pronouns = [
  { value: "she", label: "She" },
  { value: "he", label: "He" },
  { value: "they", label: "They" },
] as const;

export function Settings() {
  const [partner, setPartner] = useState<Partner>({ label: "Her", pronoun: "she" });
  const [link, setLink] = useState(true);
  const [reminders, setReminders] = useState(false);
  const name = useId();
  return (
    <main className="narrow-page px-gutter pb-12">
      <div className="-mr-3 flex items-center justify-between pt-[calc(22px+env(safe-area-inset-top))]">
        <h1 className="type-display text-32">Settings</h1>
        <span className="flex size-12 items-center justify-center">
          <CloseIcon />
        </span>
      </div>

      <Section title="The two of you">
        <label htmlFor={name} className="block text-14 text-soft">
          What you call the other person
        </label>
        <input
          id={name}
          value={partner.label}
          maxLength={20}
          autoComplete="off"
          onChange={(event) => setPartner({ ...partner, label: event.target.value })}
          className="type-display mt-1 mb-4 block h-12 w-full border-b-2 border-ink bg-transparent text-26 outline-none"
        />
        <Segments
          label="Word for them"
          options={pronouns}
          value={partner.pronoun}
          onChange={(pronoun) => setPartner({ ...partner, pronoun })}
        />
        <p className="mt-3 flex items-center gap-2.25 text-14 text-soft">
          <TwoBars you={false} partner label="" className="h-4 w-3.25" />
          It will read “{wantSentence({ you: null, partner: 1 }, partner)}”
        </p>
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

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-9">
      <h2 className="type-display mb-3 text-21">{title}</h2>
      {children}
    </section>
  );
}

function Toggle({
  on,
  onChange,
  hint,
  children,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  hint: string;
  children: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="flex min-h-12 w-full items-center justify-between gap-5 text-left"
    >
      <span>
        <span className="block text-16 font-semibold">{children}</span>
        <span className="block text-14 text-soft">{hint}</span>
      </span>
      <span className={`relative h-7.5 w-13 shrink-0 rounded-full ${on ? "bg-ink" : "bg-track"}`}>
        <span
          className={`absolute top-0.75 left-0.75 size-6 rounded-full transition-transform duration-want ${on ? "translate-x-5.5 bg-on-ink" : "bg-ink"}`}
        />
      </span>
    </button>
  );
}
