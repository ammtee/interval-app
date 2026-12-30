"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useList } from "@/components/list/list-provider";
import { BackLink } from "@/components/nav/back-link";
import { RowPoster } from "@/components/title/poster";
import { mainButton } from "@/components/ui/button";
import { TwoBars } from "@/components/ui/two-bars";
import { wantSentence } from "@/lib/domain/partner";
import { search, shortestQuery } from "@/lib/domain/search";
import { rowFacts, type Title } from "@/lib/domain/title";
import { SearchField } from "./search-field";

/** Opening search again starts afresh. Going back to it keeps the words. */
export function SearchList() {
  return <SearchScreen key={useRouter().bfcacheId} />;
}

function SearchScreen() {
  const { titles } = useList();
  const [query, setQuery] = useState("");
  const words = query.trim();
  const ready = words.length >= shortestQuery;
  const results = search(titles, query);

  return (
    <main className="narrow-page flex min-h-svh flex-col px-gutter pb-[calc(28px+env(safe-area-inset-bottom))]">
      <div className="-mr-3 flex items-center justify-between pt-[calc(22px+env(safe-area-inset-top))]">
        <h1 className="type-display text-32">Search your list</h1>
        <BackLink close fallback="/" />
      </div>
      <SearchField label="Any title, finished ones too" value={query} onChange={setQuery} />
      <p role="status" className="sr-only">
        {ready && `${results.length} ${results.length === 1 ? "title" : "titles"}`}
      </p>
      <ul className="mt-6.25 flex flex-col gap-3.5">
        {results.map((title, index) => (
          <li key={title.id}>
            <Row title={title} eager={index < 6} />
          </li>
        ))}
      </ul>
      {ready && results.length === 0 && (
        <div>
          <p className="type-display text-24 wrap-break-word">“{words}” is not on your list</p>
          <Link href={`/add?q=${encodeURIComponent(words)}`} className={`${mainButton} mt-5`}>
            Look for it to add
          </Link>
        </div>
      )}
    </main>
  );
}

function Row({ title, eager }: { title: Title; eager: boolean }) {
  const { partner } = useList();
  const { you, partner: other } = title.wants;
  return (
    <Link href={`/title/${title.id}`} className="press flex items-center gap-3.5">
      <RowPoster title={title} width={64} eager={eager} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-17 font-semibold wrap-break-word">{title.title}</span>
        <span className="text-14 text-soft">{rowFacts(title, title.genre.toLowerCase())}</span>
      </span>
      {title.status === "finished" ? (
        <span className="text-14 text-soft">Finished</span>
      ) : (
        (you !== null || other !== null) && (
          <TwoBars
            you={you !== null}
            partner={other !== null}
            label={wantSentence(title.wants, partner)}
            className="h-4 w-3.25"
          />
        )
      )}
    </Link>
  );
}
