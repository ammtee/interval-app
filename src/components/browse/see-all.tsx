"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useListed } from "@/components/list/use-listed";
import { BackLink } from "@/components/nav/back-link";
import { outlineButton } from "@/components/ui/button";
import { shelves, type Sort } from "@/lib/domain/browse";
import { regions } from "@/lib/domain/categories";
import type { TitleKind } from "@/lib/domain/title";
import { ShelfItem } from "./shelf-item";

const kindWord: Record<TitleKind, string> = { movie: "Movies", series: "Seasons", game: "Games" };
const isKind = (value: string | null): value is TitleKind => value !== null && value in kindWord;

/** One shelf of Browse as a grid, with the same region and order. */
export function SeeAll() {
  const titles = useListed();
  const asked = useSearchParams();
  const kindAsked = asked.get("kind");
  const kind = isKind(kindAsked) ? kindAsked : "movie";
  const region = regions.find((item) => item.value === asked.get("region"));
  const sort: Sort = asked.get("sort") === "rating" ? "rating" : "added";
  const genre = asked.get("genre") ?? "";
  const shelf = shelves(titles, { kind, region: region?.value ?? null, sort }).find(
    (item) => item.genre === genre,
  );

  return (
    <main className="pb-[calc(32px+env(safe-area-inset-bottom))]">
      <div className="sticky top-0 z-10 flex items-center gap-1 bg-ground pt-[calc(16px+env(safe-area-inset-top))] pr-gutter pb-2 pl-2 laptop:pl-9">
        <BackLink fallback="/browse" />
        <h1 className="type-display min-w-0 text-26">{genre || "See all"}</h1>
        {shelf && <p className="ml-1 self-end pb-2.5 text-14 text-soft">{shelf.titles.length}</p>}
      </div>
      {shelf ? (
        <>
          <p className="px-gutter text-14 text-soft">
            {region ? `${region.label} ${kindWord[kind].toLowerCase()}` : kindWord[kind]}
            {kind !== "game" && (sort === "rating" ? ", best rated first" : ", newest on the list first")}
          </p>
          <ol className="mt-5 grid grid-cols-3 gap-x-3 gap-y-6 px-gutter laptop:grid-cols-[repeat(auto-fill,var(--spacing-poster))]">
            {shelf.titles.map((title, index) => (
              <li key={title.id} className="min-w-0">
                <ShelfItem title={title} number={index + 1} eager={index < 9} look="grid" />
              </li>
            ))}
          </ol>
        </>
      ) : (
        <div className="px-gutter pt-10">
          <p className="type-display text-24">Nothing here any more</p>
          <p className="mt-2 text-soft">The last title may have been finished or removed.</p>
          <Link href="/browse" className={`${outlineButton} mt-5 w-fit`}>
            Browse your list
          </Link>
        </div>
      )}
    </main>
  );
}
