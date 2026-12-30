"use client";

import { useId, useState } from "react";
import { Segments } from "@/components/ui/filters";
import { TwoBars } from "@/components/ui/two-bars";
import { wantSentence, type Partner } from "@/lib/domain/partner";

const pronouns = [
  { value: "she", label: "She" },
  { value: "he", label: "He" },
  { value: "they", label: "They" },
] as const;

/** What the app calls the other person. A change counts at once, but never an empty name. */
export function PartnerFields({
  partner,
  onChange,
}: {
  partner: Partner;
  onChange: (partner: Partner) => void;
}) {
  const field = useId();
  const [label, setLabel] = useState(partner.label);
  return (
    <>
      <label htmlFor={field} className="block text-14 text-soft">
        What you call the other person
      </label>
      <input
        id={field}
        value={label}
        maxLength={20}
        autoComplete="off"
        onChange={(event) => {
          setLabel(event.target.value);
          const name = event.target.value.trim();
          if (name) onChange({ ...partner, label: name });
        }}
        onBlur={() => setLabel(partner.label)}
        className="type-display mt-1 mb-4 block h-12 w-full border-b-2 border-ink bg-transparent text-26 outline-none"
      />
      <Segments
        label="Word for them"
        options={pronouns}
        value={partner.pronoun}
        onChange={(pronoun) => onChange({ ...partner, pronoun })}
      />
      <p className="mt-3 flex items-center gap-2.25 text-14 text-soft">
        <TwoBars you={false} partner label="" className="h-4 w-3.25" />
        It will read “{wantSentence({ you: null, partner: 1 }, partner)}”
      </p>
    </>
  );
}
