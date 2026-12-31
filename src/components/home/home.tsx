"use client";

import Link from "next/link";
import { useState } from "react";
import { useShelf } from "@/components/browse/use-shelf";
import { useList } from "@/components/list/list-provider";
import { useListed } from "@/components/list/use-listed";
import { FactsRow } from "@/components/title/facts";
import { Poster } from "@/components/title/poster";
import { TitleHeading } from "@/components/title/title-heading";
import { iconButton, mainButton, outlineButton } from "@/components/ui/button";
import {
  ChooseIcon,
  SearchIcon,
  SettingsIcon,
  ShuffleIcon,
  SwipeIcon,
} from "@/components/ui/icons";
import { TwoBars } from "@/components/ui/two-bars";
import { pickPool, sharedList, shuffle } from "@/lib/domain/home";
import { wantSentence } from "@/lib/domain/partner";
import { readyTonight } from "@/lib/domain/release";
import { pileOf, smallestPile } from "@/lib/domain/swipe";
import type { Title } from "@/lib/domain/title";
import { Backdrop, type Layer } from "./backdrop";

export function Home() {
  const { partner, swipe, today } = useList();
  const titles = useListed();
  const pool = pickPool(titles, today);
  const shared = sharedList(titles);
  // What could be on tonight, without what is not out yet.
  const ready = readyTonight(titles, today);
  const swipeable = sharedList(ready);
  // The last few picks, newest last, so a new one can fade in over the old.
  const [picks, setPicks] = useState<{ key: number; id: string }[]>(() =>
    pool[0] ? [{ key: 0, id: pool[0].id }] : [],
  );

  const chosen = picks.at(-1);
  // The other phone can change what the pick comes from. It stays until it has been watched.
  const pick = ready.find((title) => title.id === chosen?.id) ?? pool[0];

  if (!pick) return <EmptyHome />;

  const layers: Layer[] =
    pick.id === chosen?.id
      ? picks.flatMap(({ key, id }) => {
          const title = titles.find((item) => item.id === id);
          return title ? [{ key, title }] : [];
        })
      : [{ key: -1, title: pick }];

  const change = () => {
    const other = shuffle(pool, pick.id);
    if (!other || other.id === pick.id) return;
    setPicks((current) => [
      ...current.slice(-2),
      { key: (current.at(-1)?.key ?? 0) + 1, id: other.id },
    ]);
  };

  // Without a shelf under them, the buttons have to clear the bottom bar themselves.
  const shelf = shared.filter((title) => title.id !== pick.id);

  return (
    <main className="relative isolate overflow-x-clip pb-[calc(var(--spacing-nav-clear)+env(safe-area-inset-bottom))]">
      <Backdrop layers={layers} />
      {/* The picture lets the shelf run 14px past the bottom of the screen. */}
      <div
        className={`flex flex-col laptop:min-h-[calc(100svh-100px)] ${shelf.length > 0 ? "min-h-[calc(100svh+14px)]" : "min-h-[calc(100svh-var(--spacing-nav-clear)-env(safe-area-inset-bottom))]"}`}
      >
        <Header />
        <section aria-label="Tonight’s pick" className="mt-auto px-gutter pt-40 laptop:max-w-164">
          <div aria-live="polite" className="flex flex-col gap-2.5">
            <Want title={pick} sentence={wantSentence(pick.wants, partner)} />
            <TitleHeading look="home">{pick.title}</TitleHeading>
            <FactsRow title={pick} />
          </div>
          <div className="mt-4.5 flex gap-2.5">
            <Link href={`/title/${pick.id}`} className={`${mainButton} min-w-0 flex-1`}>
              {pick.kind === "game" ? "Play tonight" : "Watch tonight"}
            </Link>
            <button type="button" aria-label="Shuffle" onClick={change} className={iconButton}>
              <ShuffleIcon />
            </button>
            <Link
              href="/tonight"
              aria-label="Choose by time, mood and rating"
              className={iconButton}
            >
              <ChooseIcon />
            </Link>
          </div>
          {(swipe.open || swipeable.length >= smallestPile) && (
            <Link
              href="/swipe"
              onClick={() => {
                // The pile either of you started today, or a new one.
                if (!swipe.open) swipe.start(pileOf(swipeable));
              }}
              className={`${outlineButton} mt-2.5 gap-2.5`}
            >
              <SwipeIcon />
              Swipe to decide
            </Link>
          )}
        </section>
        {shelf.length > 0 && <SharedShelf titles={shelf} count={shared.length} />}
      </div>
    </main>
  );
}

function Header() {
  return (
    <header className="flex items-center justify-between pt-[calc(28px+env(safe-area-inset-top))] pr-3 pl-gutter laptop:pr-9">
      <p className="flex items-center gap-2.25">
        <TwoBars you partner label="" className="h-5.5 w-4.5" />
        <span className="type-display text-25">Interval</span>
      </p>
      <div className="flex">
        <Link
          href="/search"
          aria-label="Search your list"
          className="press flex size-12 items-center justify-center"
        >
          <SearchIcon />
        </Link>
        <Link
          href="/settings"
          aria-label="Settings"
          className="press flex size-12 items-center justify-center"
        >
          <SettingsIcon />
        </Link>
      </div>
    </header>
  );
}

function Want({ title, sentence }: { title: Title; sentence: string }) {
  return (
    <p className="flex items-center gap-2.25 text-14 font-medium">
      <TwoBars
        you={title.wants.you !== null}
        partner={title.wants.partner !== null}
        label=""
        className="h-4 w-3.25"
      />
      {sentence}
    </p>
  );
}

function SharedShelf({ titles, count }: { titles: Title[]; count: number }) {
  const { drawn, rest } = useShelf(titles, "small");
  return (
    <section aria-labelledby="shared" className="mt-4 flex h-47 shrink-0 flex-col justify-between">
      <div className="flex items-baseline justify-between px-gutter">
        <h2 id="shared" className="pt-2.5 text-17 font-semibold">
          {count} you both want
        </h2>
        <Link
          href="/both"
          aria-label="See all you both want"
          className="relative text-14 text-on-tint before:absolute before:-inset-x-3 before:-inset-y-3"
        >
          See all
        </Link>
      </div>
      <ul className="scroll-row flex gap-2.5 px-gutter">
        {drawn.map((title, index) => (
          <li key={title.id} aria-posinset={index + 1} aria-setsize={titles.length}>
            <Link href={`/title/${title.id}`} aria-label={title.title} className="press block">
              <Poster title={title} look="small" />
            </Link>
          </li>
        ))}
        {rest}
      </ul>
    </section>
  );
}

function EmptyHome() {
  return (
    <main className="flex min-h-svh flex-col pb-nav-clear">
      {/* Settings, and signing out, stay within reach. */}
      <Header />
      <div className="flex flex-1 flex-col items-start justify-center gap-3 px-gutter">
        <h1 className="type-display text-32">Nothing to pick from yet</h1>
        <p className="text-soft">Add a few titles, and one of them will be here tonight.</p>
        <Link href="/add" className={`mt-3 px-5 ${mainButton}`}>
          Add a title
        </Link>
      </div>
    </main>
  );
}
