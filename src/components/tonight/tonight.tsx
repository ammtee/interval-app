"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type ReactNode } from "react";
import { useList } from "@/components/list/list-provider";
import { useListed } from "@/components/list/use-listed";
import { BackLink } from "@/components/nav/back-link";
import { Poster } from "@/components/title/poster";
import { RowHeading } from "@/components/title/title-heading";
import { mainButton, outlineButton } from "@/components/ui/button";
import { Chips, Segments } from "@/components/ui/filters";
import { TwoBars } from "@/components/ui/two-bars";
import { moods } from "@/lib/domain/categories";
import { shuffle } from "@/lib/domain/home";
import { pileOf } from "@/lib/domain/swipe";
import { formatLength, formatRating, kindName, type Title } from "@/lib/domain/title";
import {
  fitsTonight,
  ratings,
  timeLabel,
  times,
  usualTonight,
  type Tonight as Choices,
} from "@/lib/domain/tonight";

const timeOptions = times.map((value) => ({ value, label: timeLabel(value) }));
const ratingOptions = ratings.map((value) => ({
  value,
  label: value === null ? "Any" : `${value}+`,
}));

/** Opening this again starts afresh. Going back to it keeps the choices. */
export function Tonight() {
  return <TonightScreen key={useRouter().bfcacheId} />;
}

function TonightScreen() {
  const { swipe, joined, today } = useList();
  const titles = useListed();
  const [choices, setChoices] = useState(usualTonight);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const row = useRef<HTMLUListElement>(null);
  const fits = fitsTonight(titles, choices, today);
  const picked = fits.find((title) => title.id === pickedId);

  const change = (update: Partial<Choices>) => {
    setChoices((current) => ({ ...current, ...update }));
    setPickedId(null);
    row.current?.scrollTo({ left: 0 });
  };

  const pick = () => {
    const next = shuffle(fits, pickedId ?? undefined);
    if (!next) return;
    setPickedId(next.id);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior = still ? "auto" : "smooth";
    const list = row.current;
    const poster = list?.children[fits.indexOf(next)];
    if (!list || !(poster instanceof HTMLElement)) return;
    // Only the row moves sideways. The page moves up when the row is under the buttons.
    const middle = poster.offsetLeft - list.offsetLeft - (list.clientWidth - poster.offsetWidth) / 2;
    list.scrollTo({ left: middle, behavior });
    // On a laptop the posters wrap, so the picked one may be further down.
    const wraps = list.scrollWidth <= list.clientWidth;
    (wraps ? poster : list).scrollIntoView({ block: "nearest", behavior });
  };

  return (
    <main className="flex min-h-svh flex-col laptop:grid laptop:grid-cols-[34rem_1fr] laptop:grid-rows-[auto_auto_1fr_auto]">
      <div className="flex items-center justify-between pt-[calc(22px+env(safe-area-inset-top))] pr-2 pl-gutter laptop:col-span-2 laptop:pr-9">
        <h1 className="type-display text-32">What fits tonight?</h1>
        <BackLink close fallback="/" />
      </div>

      <div className="mt-5.5 flex flex-col gap-6 px-gutter laptop:col-start-1 laptop:row-span-2 laptop:row-start-2 laptop:mt-8">
        <Choice title="We have">
          <Segments
            label="We have"
            options={timeOptions}
            value={choices.minutes}
            onChange={(minutes) => change({ minutes })}
          />
        </Choice>
        <Choice title="We’re in the mood for">
          <Chips
            label="We’re in the mood for"
            options={moods}
            chosen={choices.moods}
            onToggle={(mood) =>
              change({
                moods: choices.moods.includes(mood)
                  ? choices.moods.filter((item) => item !== mood)
                  : [...choices.moods, mood],
              })
            }
          />
        </Choice>
        <Choice title="IMDb rating">
          <Segments
            label="IMDb rating"
            options={ratingOptions}
            value={choices.rating}
            onChange={(rating) => change({ rating })}
          />
        </Choice>
        <Switch on={choices.onlyBoth} onChange={(onlyBoth) => change({ onlyBoth })}>
          <TwoBars you partner label="" className="h-5 w-4" />
          Only what you both want
        </Switch>
      </div>

      <div className="mt-9 flex items-baseline justify-between gap-4 px-gutter laptop:col-start-2 laptop:row-start-2 laptop:mt-8">
        <h2 aria-live="polite" className="type-display text-26">
          {picked ? (
            <RowHeading>{picked.title}</RowHeading>
          ) : (
            `${fits.length || "No"} ${fits.length === 1 ? "title fits" : "titles fit"}`
          )}
        </h2>
        {fits.length > 0 && (
          <p className="shrink-0 text-14 text-soft">
            {picked ? "Picked for you both" : "Best rated first"}
          </p>
        )}
      </div>

      {fits.length > 0 ? (
        <ul ref={row} className="scroll-row mt-3 flex scroll-mb-22 gap-2.5 px-gutter pb-8 laptop:col-start-2 laptop:row-start-3 laptop:flex-wrap laptop:content-start laptop:gap-x-4 laptop:gap-y-6 laptop:overflow-visible">
          {fits.map((title, index) => (
            <li
              key={title.id}
              className={`shrink-0 transition-opacity duration-want ${picked && picked !== title ? "opacity-35" : ""}`}
            >
              <Fit title={title} eager={index < 5} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 px-gutter pb-8 text-soft laptop:col-start-2 laptop:row-start-3">Try more time, or fewer moods.</p>
      )}

      <div className="sticky bottom-0 mt-auto flex gap-2.5 bg-ground px-gutter pt-2 pb-[calc(26px+env(safe-area-inset-bottom))] laptop:col-start-1 laptop:row-start-4 laptop:pb-12">
        {fits.length === 0 ? (
          <button
            type="button"
            onClick={() => change({ ...usualTonight, minutes: null })}
            className={`${mainButton} flex-1`}
          >
            Clear the choices
          </button>
        ) : picked ? (
          <>
            <Link href={`/title/${picked.id}`} className={`${mainButton} min-w-0 flex-1`}>
              {picked.kind === "game" ? "Play tonight" : "Watch tonight"}
            </Link>
            {fits.length > 1 && (
              <button type="button" onClick={pick} className={outlineButton}>
                Pick again
              </button>
            )}
          </>
        ) : (
          <>
            <button type="button" onClick={pick} className={`${mainButton} min-w-0 flex-1`}>
              Pick one for us
            </button>
            {fits.length > 1 && (
              <Link
                href="/swipe"
                onClick={() => {
                  if (joined) swipe.start(pileOf(fits));
                }}
                className={`${outlineButton} min-w-23.5`}
              >
                Swipe
              </Link>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function Choice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2.5 text-16 leading-6 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Switch({
  on,
  onChange,
  children,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  children: ReactNode;
}) {
  const label = useId();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-labelledby={label}
      onClick={() => onChange(!on)}
      className="flex min-h-12 items-center justify-between text-16 font-semibold"
    >
      <span id={label} className="flex items-center gap-3">
        {children}
      </span>
      <span
        className={`relative h-7.5 w-13 rounded-full bg-track after:absolute after:inset-0 after:rounded-full after:bg-ink after:transition-opacity after:duration-want ${on ? "" : "after:opacity-0"}`}
      >
        <span
          className={`absolute top-0.75 left-0.75 z-10 size-6 rounded-full transition-transform duration-want ${on ? "translate-x-5.5 bg-on-ink" : "bg-ink"}`}
        />
      </span>
    </button>
  );
}

function Fit({ title, eager }: { title: Title; eager: boolean }) {
  const length = title.runtimeMin === null ? kindName[title.kind] : formatLength(title.runtimeMin);
  return (
    <Link href={`/title/${title.id}`} className="press relative flex w-poster-small flex-col gap-1.5">
      <Poster title={title} look="small" eager={eager} />
      <span className="flex justify-between text-13">
        <span className="sr-only">{title.title}</span>
        <span className="text-soft">{length}</span>
        {title.imdbRating !== null && (
          <span className="font-semibold">
            <span className="sr-only">IMDb </span>
            {formatRating(title.imdbRating)}
          </span>
        )}
      </span>
    </Link>
  );
}
