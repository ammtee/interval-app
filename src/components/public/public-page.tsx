"use client";

import { useState } from "react";
import { useShelf } from "@/components/browse/use-shelf";
import { SearchField } from "@/components/search/search-field";
import { IgdbCredit, TmdbCredit } from "@/components/credits/credits";
import { Poster, RowPoster } from "@/components/title/poster";
import { HeadingTabs } from "@/components/ui/filters";
import { CloseIcon, SearchIcon } from "@/components/ui/icons";
import { TwoBars } from "@/components/ui/two-bars";
import { byGenre } from "@/lib/domain/browse";
import { search, shortestQuery } from "@/lib/domain/search";
import { formatRating, releaseText, rowFacts, type TitleKind } from "@/lib/domain/title";
import type { PublicTitle } from "@/lib/public/titles";

const kinds = [
  { value: "movie", label: "Movies" },
  { value: "series", label: "Seasons" },
  { value: "game", label: "Games" },
] as const;

const iconButton = "press flex size-12 items-center justify-center";

/** What friends see through the link. It is given nothing about wants, notes, names or IMDb. */
export function PublicPage({ titles }: { titles: PublicTitle[] }) {
  const [searching, setSearching] = useState(false);
  return (
    <main className="flex min-h-svh flex-col pb-[calc(28px+env(safe-area-inset-bottom))]">
      <h1 className="sr-only">A shared watchlist</h1>
      <div className="flex items-center justify-between pt-[calc(22px+env(safe-area-inset-top))] pr-3 pl-gutter laptop:pr-9">
        <p className="flex items-center gap-2.25">
          <TwoBars you partner label="" className="h-5.5 w-4.5" />
          <span className="type-display text-25">Interval</span>
        </p>
        <button
          type="button"
          aria-label={searching ? "Close search" : "Search this list"}
          onClick={() => setSearching(!searching)}
          className={iconButton}
        >
          {searching ? <CloseIcon /> : <SearchIcon />}
        </button>
      </div>
      {searching ? <Found titles={titles} /> : <Shelves titles={titles} />}
      <footer className="mx-gutter mt-auto border-t border-line pt-6 text-14 text-soft">
        <div className="flex max-w-164 flex-col gap-4">
          <TmdbCredit />
          <IgdbCredit />
        </div>
      </footer>
    </main>
  );
}

function Shelves({ titles }: { titles: PublicTitle[] }) {
  const [kind, setKind] = useState<TitleKind>("movie");
  const shown = byGenre(titles.filter((title) => title.kind === kind));
  return (
    <>
      <p className="mt-1 mb-6 px-gutter text-soft">A list shared with you, to look through.</p>
      <HeadingTabs label="Kind" options={kinds} value={kind} onChange={setKind} />
      <div className="mt-5 mb-12 flex flex-col gap-7">
        {shown.map(({ genre, titles: shelf }, row) => (
          <PublicShelf key={`${kind} ${genre}`} genre={genre} titles={shelf} row={row} />
        ))}
        {shown.length === 0 && <p className="px-gutter pt-8 text-soft">Nothing of this kind yet.</p>}
      </div>
    </>
  );
}

/** What stands under a poster here, for the shelf to know how tall it will be. */
const publicWords = (title: PublicTitle, index: number) => ({
  name: [`${index + 1} ${title.title}`, releaseText(title)].filter(Boolean).join(", "),
  score: title.tmdbRating === null ? null : `TMDB ${formatRating(title.tmdbRating)}`,
});

function PublicShelf({ genre, titles, row }: { genre: string; titles: PublicTitle[]; row: number }) {
  const { drawn, rest } = useShelf(titles, "shelf", publicWords);
  return (
    <section aria-label={genre}>
      <h2 className="type-display px-gutter pb-2.5 text-21 leading-6.5">
        {genre}{" "}
        <span className="font-sans text-14 font-normal tracking-normal text-soft">
          {titles.length}
        </span>
      </h2>
      <ol
        // Nothing in it can be opened, so the row itself takes the keyboard.
        tabIndex={0}
        aria-label={genre}
        className="scroll-row flex gap-3 px-gutter"
      >
        {drawn.map((title, index) => (
          <li
            key={index}
            aria-posinset={index + 1}
            aria-setsize={titles.length}
            className="flex w-poster shrink-0 flex-col gap-2"
          >
            <Poster title={title} eager={row < 2 && index < 3} />
            <span className="text-14 leading-caption">
              <span className="text-soft">{index + 1}</span> {title.title}
              {releaseText(title) && (
                <>
                  , <span className="text-soft">{releaseText(title)}</span>
                </>
              )}
            </span>
            <Score title={title} />
          </li>
        ))}
        {rest}
      </ol>
    </section>
  );
}

function Score({ title }: { title: PublicTitle }) {
  if (title.tmdbRating === null) return null;
  return <span className="text-13 font-semibold">TMDB {formatRating(title.tmdbRating)}</span>;
}

function Found({ titles }: { titles: PublicTitle[] }) {
  const [query, setQuery] = useState("");
  const words = query.trim();
  const ready = words.length >= shortestQuery;
  const results = search(titles, query);
  return (
    <div className="narrow-page mb-12 w-full px-gutter">
      <SearchField label="Search this list" value={query} onChange={setQuery} />
      <p role="status" className="sr-only">
        {ready && `${results.length} ${results.length === 1 ? "title" : "titles"}`}
      </p>
      <ul className="mt-6.25 flex flex-col gap-3.5">
        {results.map((title, index) => (
          <li key={index} className="flex items-center gap-3.5">
            <RowPoster title={title} width={64} eager={index < 6} />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-17 font-semibold wrap-break-word">{title.title}</span>
              <span className="text-14 text-soft">{rowFacts(title, title.genre.toLowerCase())}</span>
            </span>
            <Score title={title} />
          </li>
        ))}
      </ul>
      {ready && results.length === 0 && (
        <p className="type-display text-24 wrap-break-word">“{words}” is not on this list</p>
      )}
    </div>
  );
}
