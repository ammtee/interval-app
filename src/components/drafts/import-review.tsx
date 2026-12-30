"use client";

import { useState } from "react";
import { mainButton } from "@/components/ui/button";

export type Doubt = {
  title: string;
  /** "2010, movie", or null when nobody knows what it is. */
  facts: string | null;
  check: string | null;
};

const small =
  "press flex h-12 items-center justify-center rounded-button border px-4 text-15 font-semibold whitespace-nowrap";

/** The titles the import was not sure about. Nothing is added until each has an answer. */
export function ImportReview({ doubts, sure }: { doubts: Doubt[]; sure: number }) {
  const [kept, setKept] = useState<string[]>([]);
  const left = doubts.length - kept.length;
  return (
    <main className="narrow-page flex min-h-svh flex-col px-gutter">
      <h1 className="type-display pt-[calc(34px+env(safe-area-inset-top))] text-32">
        Are these right?
      </h1>
      <p className="mt-2 text-soft">
        {sure} titles are ready. These {doubts.length} could mean something else, so you decide.
      </p>
      <ul className="mt-7 flex flex-col gap-7 pb-8">
        {doubts.map(({ title, facts, check }) => {
          const done = kept.includes(title);
          return (
            <li key={title}>
              <p className="text-17 font-semibold wrap-break-word">
                {title}
                {facts && <span className="font-normal text-soft">, {facts}</span>}
              </p>
              <p className="mt-0.5 text-14 text-soft">{check ?? "Nobody knows what this one is."}</p>
              <div className="mt-3 flex gap-2.5">
                {facts && (
                  <button
                    type="button"
                    aria-pressed={done}
                    onClick={() =>
                      setKept(done ? kept.filter((item) => item !== title) : [...kept, title])
                    }
                    className={`${small} border-ink aria-pressed:bg-ink aria-pressed:text-on-ink`}
                  >
                    {done ? "Kept" : "Keep"}
                  </button>
                )}
                {!done && (
                  <button type="button" className={`${small} ${facts ? "border-outline" : "border-ink"}`}>
                    {facts ? "Find another" : "Look for it"}
                  </button>
                )}
                {!done && (
                  <button type="button" className={`${small} border-transparent text-soft`}>
                    Leave out
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <div className="sticky bottom-0 mt-auto bg-ground pt-3 pb-[calc(26px+env(safe-area-inset-bottom))]">
        <button type="button" disabled={left > 0} className={`${mainButton} w-full disabled:bg-raised-2 disabled:text-soft`}>
          {left > 0 ? `${left} left to answer` : `Add all ${sure + doubts.length}`}
        </button>
      </div>
    </main>
  );
}
