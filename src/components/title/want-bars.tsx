"use client";

import { useState } from "react";
import { useList } from "@/components/list/list-provider";
import { wantHint, wantSentence } from "@/lib/domain/partner";
import type { Title } from "@/lib/domain/title";

/** The two large bars. The left one is yours to tap. */
export function WantBars({ title }: { title: Title }) {
  const { partner, toggleWant } = useList();
  const [tapped, setTapped] = useState(false);
  const you = title.wants.you !== null;

  return (
    <div className="flex items-center gap-4">
      {/* The button is wider than its bar, for the finger. It hangs into the margin. */}
      <div className="-ml-3.75 flex items-center">
        <button
          type="button"
          aria-pressed={you}
          aria-label="You want this"
          onClick={() => {
            toggleWant(title.id);
            setTapped(true);
          }}
          className="flex h-14 w-12 items-center justify-center"
        >
          <Bar filled={you} />
        </button>
        <span className="-ml-1.75">
          <Bar filled={title.wants.partner !== null} />
        </span>
      </div>
      <p role="status" className="flex flex-col text-14 text-on-tint">
        <span className="text-17 font-semibold text-ink">{wantSentence(title.wants, partner)}</span>
        {wantHint(title.wants, partner, tapped)}
      </p>
    </div>
  );
}

function Bar({ filled }: { filled: boolean }) {
  return (
    <span className="relative block h-14 w-4.5 overflow-hidden rounded-bar after:absolute after:inset-0 after:rounded-bar after:border-2 after:border-ink">
      <span
        className={`absolute inset-0 origin-bottom bg-ink transition-transform duration-want ease-out ${filled ? "" : "scale-y-0"}`}
      />
    </span>
  );
}
