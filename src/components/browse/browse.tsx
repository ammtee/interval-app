"use client";

import Link from "next/link";
import { useState } from "react";
import { useList } from "@/components/list/list-provider";
import { Poster } from "@/components/title/poster";
import { HeadingTabs, WordFilters } from "@/components/ui/filters";
import { SortIcon } from "@/components/ui/icons";
import { TwoBars } from "@/components/ui/two-bars";
import { shelves, type Shelf, type Sort } from "@/lib/domain/browse";
import { wantSentence } from "@/lib/domain/partner";
import {
  formatRating,
  releaseText,
  type Title,
  type TitleKind,
  type TitleRegion,
} from "@/lib/domain/title";

const kinds = [
  { value: "movie", label: "Movies" },
  { value: "series", label: "Seasons" },
  { value: "game", label: "Games" },
] as const;

const regions: { value: TitleRegion | null; label: string }[] = [
  { value: null, label: "All" },
  { value: "hollywood", label: "Hollywood" },
  { value: "bollywood", label: "Bollywood" },
  { value: "anime", label: "Anime" },
  { value: "international", label: "International" },
];

const sortName: Record<Sort, string> = { added: "recently added", rating: "IMDb rating" };

export function Browse() {
  const { titles } = useList();
  const [kind, setKind] = useState<TitleKind>("movie");
  const [region, setRegion] = useState<TitleRegion | null>(null);
  const [sort, setSort] = useState<Sort>("added");
  const shown = shelves(titles, { kind, region, sort });

  const toTop = () => window.scrollTo({ top: 0 });

  return (
    <main className="pb-[calc(var(--spacing-nav-clear)+env(safe-area-inset-bottom))]">
      <h1 className="sr-only">Browse</h1>
      <div className="sticky top-0 z-10 bg-ground pt-[calc(22px+env(safe-area-inset-top))]">
        <HeadingTabs
          label="Kind"
          options={kinds}
          value={kind}
          onChange={(value) => {
            setKind(value);
            toTop();
          }}
        />
        {kind === "game" ? (
          <div className="h-3" />
        ) : (
          <div className="mt-1">
            <WordFilters
              label="Region"
              options={regions}
              value={region}
              onChange={(value) => {
                setRegion(value);
                toTop();
              }}
            />
          </div>
        )}
      </div>
      {/* Games have no IMDb rating, so there is only one way to sort them. */}
      {kind !== "game" && shown.length > 0 && (
        <button
          type="button"
          onClick={() => {
            setSort(sort === "added" ? "rating" : "added");
            toTop();
          }}
          className="mt-0.5 ml-gutter flex min-h-touch items-center gap-2 text-14 text-soft"
        >
          <SortIcon className="size-4.5" />
          <span>
            Sorted by <span className="ml-1 font-semibold text-ink">{sortName[sort]}</span>
          </span>
        </button>
      )}
      <div className="mt-1 flex flex-col gap-5.5">
        {shown.map((shelf, index) => (
          <GenreShelf key={`${kind} ${shelf.genre}`} shelf={shelf} first={index === 0} />
        ))}
      </div>
      {shown.length === 0 && <EmptyBrowse />}
    </main>
  );
}

function GenreShelf({
  shelf: { genre, titles },
  first,
}: {
  shelf: Shelf;
  first: boolean;
}) {
  return (
    <section aria-label={genre}>
      <div className="flex items-baseline justify-between px-gutter pb-2.5">
        <h2 className="type-display text-21 leading-6.5">
          {genre}{" "}
          <span className="font-sans text-14 leading-none font-normal tracking-normal text-soft">
            {titles.length}
          </span>
        </h2>
        <Link
          href="/all"
          aria-label={`See all ${genre}`}
          className="relative text-14 text-soft before:absolute before:-inset-x-3 before:-inset-y-3"
        >
          See all
        </Link>
      </div>
      <ol className="scroll-row flex snap-x snap-proximity scroll-pl-gutter gap-3 px-gutter">
        {titles.map((title, index) => (
          <li key={title.id} className="w-poster shrink-0 snap-start">
            <ShelfItem title={title} number={index + 1} eager={first && index < 3} />
          </li>
        ))}
      </ol>
    </section>
  );
}

function ShelfItem({
  title,
  number,
  eager,
}: {
  title: Title;
  number: number;
  eager: boolean;
}) {
  const { partner } = useList();
  const release = releaseText(title);
  const wanted = title.wants.you !== null || title.wants.partner !== null;
  return (
    <Link href={`/title/${title.id}`} className="press flex flex-col gap-2">
      <Poster title={title} eager={eager} />
      <span className="text-14 leading-caption">
        <span className="text-soft">{number}</span> {title.title}
        {release && (
          <>
            , <span className="text-soft">{release}</span>
          </>
        )}
      </span>
      <span className="flex min-h-4 items-center justify-between text-13 font-semibold">
        {title.imdbRating !== null && <span>IMDb {formatRating(title.imdbRating)}</span>}
        {wanted && (
          <TwoBars
            you={title.wants.you !== null}
            partner={title.wants.partner !== null}
            label={wantSentence(title.wants, partner)}
            className="h-3.5 w-2.75"
          />
        )}
      </span>
    </Link>
  );
}

function EmptyBrowse() {
  return (
    <div className="px-gutter pt-16">
      <p className="type-display text-24">Nothing here yet</p>
      <p className="mt-2 text-soft">Try another filter, or add a title.</p>
    </div>
  );
}
