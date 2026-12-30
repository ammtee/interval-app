"use client";

import { useState } from "react";
import { Poster } from "@/components/title/poster";
import { HeadingTabs } from "@/components/ui/filters";
import { SearchIcon } from "@/components/ui/icons";
import { TwoBars } from "@/components/ui/two-bars";
import { shelves } from "@/lib/domain/browse";
import { releaseText, type TitleKind } from "@/lib/domain/title";
import { sampleTitles } from "@/lib/sample/titles";

const kinds = [
  { value: "movie", label: "Movies" },
  { value: "series", label: "Seasons" },
  { value: "game", label: "Games" },
] as const;

/** Sample text, only to show where the TMDB score goes. */
const sampleScore = "TMDB 0.0";

/** What friends see through the link. No wants, notes, names or IMDb ratings. */
export function PublicPage() {
  const [kind, setKind] = useState<TitleKind>("movie");
  const shown = shelves(sampleTitles, { kind, region: null, sort: "added" });
  return (
    <main className="pb-16">
      <div className="flex items-center justify-between pt-[calc(22px+env(safe-area-inset-top))] pr-3 pl-gutter laptop:pr-9">
        <p className="flex items-center gap-2.25">
          <TwoBars you partner label="" className="h-5.5 w-4.5" />
          <span className="type-display text-25">Interval</span>
        </p>
        <span className="flex size-12 items-center justify-center">
          <SearchIcon />
        </span>
      </div>
      <p className="mt-1 mb-6 px-gutter text-soft">A list shared with you, to look through.</p>
      <h1 className="sr-only">A shared watchlist</h1>
      <HeadingTabs label="Kind" options={kinds} value={kind} onChange={setKind} />
      <div className="mt-5 flex flex-col gap-7">
        {shown.map(({ genre, titles }) => (
          <section key={genre} aria-label={genre}>
            <h2 className="type-display px-gutter pb-2.5 text-21 leading-6.5">
              {genre}{" "}
              <span className="font-sans text-14 font-normal tracking-normal text-soft">
                {titles.length}
              </span>
            </h2>
            <ol className="scroll-row flex gap-3 px-gutter">
              {titles.map((title, index) => (
                <li key={title.id} className="flex w-poster shrink-0 flex-col gap-2">
                  <Poster title={title} eager={index < 3} />
                  <span className="text-14 leading-caption">
                    <span className="text-soft">{index + 1}</span> {title.title}
                    {releaseText(title) && (
                      <>
                        , <span className="text-soft">{releaseText(title)}</span>
                      </>
                    )}
                  </span>
                  {title.kind !== "game" && (
                    <span className="text-13 font-semibold">{sampleScore}</span>
                  )}
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </main>
  );
}

