"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { useList } from "@/components/list/list-provider";
import { BackLink } from "@/components/nav/back-link";
import { RowPoster } from "@/components/title/poster";
import { regions, suggestMoods } from "@/lib/domain/categories";
import { findOnList, search, shortestQuery, type SearchResult } from "@/lib/domain/search";
import { kindName, type Title } from "@/lib/domain/title";

/** A longer list than this means the words are too loose to be useful. */
const mostResults = 30;

/** Opening Add again starts afresh. Going back to it keeps the search. */
export function Add(props: { catalogue: SearchResult[] }) {
  return <AddScreen key={useRouter().bfcacheId} {...props} />;
}

function AddScreen({ catalogue }: { catalogue: SearchResult[] }) {
  const { titles, addTitle } = useList();
  const [query, setQuery] = useState("");
  // Titles added on this visit, so their suggestions can be checked straight away.
  const [added, setAdded] = useState<string[]>([]);
  const field = useId();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => input.current?.focus({ preventScroll: true }), []);

  const results = search(catalogue, query).slice(0, mostResults);
  const ready = query.trim().length >= shortestQuery;
  const byHand = `/add/by-hand${query.trim() ? `?title=${encodeURIComponent(query.trim())}` : ""}`;

  const add = ({ title, kind, region, genre, releaseYear, posterUrl, tint }: SearchResult) => {
    const id = addTitle(
      {
        title,
        kind,
        region,
        genre,
        releaseYear,
        moods: suggestMoods(genre),
        moodsSuggested: true,
      },
      { posterUrl, tint },
    );
    setAdded((current) => [...current, id]);
  };

  return (
    <main className="flex min-h-svh flex-col px-gutter">
      <div className="-mr-3 flex items-center justify-between pt-[calc(22px+env(safe-area-inset-top))]">
        <h1 className="type-display text-32">Add a title</h1>
        <BackLink close fallback="/" />
      </div>
      <div className="mt-4">
        <label htmlFor={field} className="block text-14 leading-6.25 text-soft">
          Movie, season, anime or game
        </label>
        <input
          id={field}
          ref={input}
          type="search"
          value={query}
          autoComplete="off"
          enterKeyHint="search"
          onChange={(event) => setQuery(event.target.value)}
          className="type-display mt-1 block h-16 w-full appearance-none border-b-2 border-ink bg-transparent text-38 outline-none [&::-webkit-search-cancel-button]:hidden"
        />
      </div>
      <p role="status" className="sr-only">
        {ready && `${results.length} ${results.length === 1 ? "result" : "results"}`}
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
      {ready && results.length === 0 && (
        <div>
          <p className="type-display text-24">No title by that name</p>
          <p className="mt-2 text-soft">Check the spelling, or add it by hand.</p>
        </div>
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
