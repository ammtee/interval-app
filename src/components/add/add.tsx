"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useList } from "@/components/list/list-provider";
import { BackLink } from "@/components/nav/back-link";
import { SearchField } from "@/components/search/search-field";
import { useLiveSearch } from "@/components/search/use-live-search";
import { RowPoster } from "@/components/title/poster";
import { quietButton } from "@/components/ui/button";
import { regions, suggestMoods } from "@/lib/domain/categories";
import { parseFoundKey } from "@/lib/domain/found";
import { findOnList, shortestQuery, type SearchResult } from "@/lib/domain/search";
import { kindName, type Title } from "@/lib/domain/title";

/** A longer list than this means the words are too loose to be useful. */
const mostResults = 30;

/** Opening Add again starts afresh. Going back to it keeps the search. */
export function Add() {
  return <AddScreen key={useRouter().bfcacheId} />;
}

function AddScreen() {
  const { titles, addTitle } = useList();
  // The search of the list hands over what it could not find.
  const asked = useSearchParams().get("q") ?? "";
  const [query, setQuery] = useState(asked);
  // Titles added on this visit, so their suggestions can be checked straight away.
  const [added, setAdded] = useState<string[]>([]);

  const ready = query.trim().length >= shortestQuery;
  const live = useLiveSearch(query, ready);
  const results = ready ? live.results.slice(0, mostResults) : [];
  const byHand = `/add/by-hand${query.trim() ? `?title=${encodeURIComponent(query.trim())}` : ""}`;

  const add = (result: SearchResult) => {
    const { title, kind, region, genre, releaseYear, posterUrl, tint } = result;
    const added = addTitle(
      {
        title,
        kind,
        region,
        genre,
        releaseYear,
        moods: suggestMoods(genre),
        moodsSuggested: true,
      },
      { posterUrl, tint, sourceKey: parseFoundKey(result.id) && result.id },
    );
    if (added) setAdded((current) => [...current, added]);
  };

  return (
    <main className="narrow-page flex min-h-svh flex-col px-gutter">
      <div className="-mr-3 flex items-center justify-between pt-[calc(22px+env(safe-area-inset-top))]">
        <h1 className="type-display text-32">Add a title</h1>
        <BackLink close fallback="/" />
      </div>
      <SearchField label="Movie, season, anime or game" value={query} onChange={setQuery} />
      <p role="status" className="sr-only">
        {ready && live.state === "idle" && `${results.length} ${results.length === 1 ? "result" : "results"}`}
      </p>
      <ul className="mt-6.25 flex flex-col gap-3.5 pb-8">
        {results.map((result, index) => {
          const known = findOnList(titles, result);
          return (
            <li key={result.id}>
              {known ? (
                <KnownRow title={known} eager={index < 5} justAdded={added.includes(known.id)} />
              ) : (
                <div className="flex items-center gap-3.5">
                  <RowPoster title={result} width={64} eager={index < 5} />
                  <Name result={result} />
                  <button
                    type="button"
                    aria-label={`Add ${result.title}`}
                    onClick={() => add(result)}
                    className="press h-12 min-w-21 rounded-button border border-ink text-15 font-semibold"
                  >
                    Add
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {ready && live.state === "waiting" && results.length === 0 && <WaitingRows />}
      {ready && live.state === "idle" && live.missing && (
        <p role="status" className="pb-6 text-14 text-soft">
          {live.missing === "games" ? "Games" : "Films and series"} could not be searched just now.
        </p>
      )}
      {ready && live.state === "idle" && results.length === 0 && (
        <Say title="No title by that name">Check the spelling, or add it by hand.</Say>
      )}
      {ready && live.state === "offline" && (
        <Say title="You’re offline">Searching needs a connection.</Say>
      )}
      {ready && live.state === "failed" && (
        <Say title="The search did not work">
          <button type="button" onClick={live.retry} className={quietButton}>
            Try again
          </button>
        </Say>
      )}
      <div className="sticky bottom-0 mt-auto bg-ground pb-[calc(28px+env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between border-t border-line pt-3.5">
          <p className="text-soft">Can’t find it?</p>
          <Link href={byHand} className="press flex min-h-12 items-center font-semibold">
            Add it by hand
          </Link>
        </div>
      </div>
    </main>
  );
}

function Say({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div role="status">
      <p className="type-display text-24">{title}</p>
      <div className="mt-2 text-soft">{children}</div>
    </div>
  );
}

/** The shape of the results, holding still until they arrive. */
function WaitingRows() {
  return (
    <div role="status" className="flex flex-col gap-3.5">
      <p className="sr-only">Searching</p>
      {[0, 1, 2, 3].map((row) => (
        <div key={row} aria-hidden="true" className="flex items-center gap-3.5">
          <div className="aspect-2/3 w-16 rounded-poster bg-raised-2" />
          <div className="flex flex-col gap-2">
            <div className="h-4 w-40 rounded-bar bg-raised-2" />
            <div className="h-3.5 w-28 rounded-bar bg-raised-2" />
          </div>
        </div>
      ))}
    </div>
  );
}

function Name({ result }: { result: Pick<Title, "title" | "kind" | "releaseYear"> }) {
  const facts = [result.releaseYear, kindName[result.kind].toLowerCase()].filter(Boolean);
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="text-17 font-semibold wrap-break-word">{result.title}</span>
      <span className="text-14 text-soft">{facts.join(", ")}</span>
    </span>
  );
}

/** Already on the list, finished ones too. A new one offers its suggestions for a check. */
function KnownRow({
  title,
  justAdded,
  eager,
}: {
  title: Title;
  justAdded: boolean;
  eager: boolean;
}) {
  if (!justAdded) {
    return (
      <Link href={`/title/${title.id}`} className="press flex items-center gap-3.5">
        <RowPoster title={title} width={64} eager={eager} />
        <Name result={title} />
        <span className="text-14 text-soft">
          {title.status === "finished" ? "Finished" : "On your list"}
        </span>
      </Link>
    );
  }
  const region = regions.find((item) => item.value === title.region)?.label;
  return (
    <div className="flex items-center gap-3.5">
      <RowPoster title={title} width={64} eager={eager} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-17 font-semibold wrap-break-word">{title.title}</span>
        <span role="status" className="text-14 text-soft">
          Added to {[region, title.genre].filter(Boolean).join(", ")}
        </span>
      </span>
      <Link
        href={`/title/${title.id}/edit`}
        aria-label={`Change the details of ${title.title}`}
        className="press flex h-12 min-w-touch items-center justify-end text-15 font-semibold"
      >
        Change
      </Link>
    </div>
  );
}
