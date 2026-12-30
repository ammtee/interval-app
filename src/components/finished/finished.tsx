"use client";

import Link from "next/link";
import { useList } from "@/components/list/list-provider";
import { RowPoster } from "@/components/title/poster";
import { finishedMonths, finishedSince, shortDate } from "@/lib/domain/finished";
import { finishedVerb, rowFacts } from "@/lib/domain/title";

export function Finished() {
  const { titles } = useList();
  const months = finishedMonths(titles);

  return (
    <main className="flex min-h-svh flex-col px-gutter pt-[calc(34px+env(safe-area-inset-top))] pb-[calc(108px+env(safe-area-inset-bottom))]">
      <div className="flex items-end justify-between gap-4">
        <h1 className="type-display text-32">Finished</h1>
        <p className="text-14 text-soft">{finishedSince(months)}</p>
      </div>
      <div className="mt-9.5 flex flex-col gap-9.5">
        {months.map(({ label, titles: group }, month) => (
          <section key={label} aria-label={label}>
            <h2 className="type-display text-21 leading-6.25">{label}</h2>
            <ul className="mt-3.5 flex flex-col gap-3.5 laptop:grid laptop:grid-cols-2 laptop:gap-x-18 laptop:gap-y-5">
              {group.map((title, index) => (
                <li key={title.id}>
                  <Link href={`/title/${title.id}`} className="press flex items-center gap-3.5">
                    <RowPoster title={title} width={56} eager={month === 0 && index < 6} />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-17 font-semibold wrap-break-word">{title.title}</span>
                      <span className="text-14 text-soft">
                        {rowFacts(title, finishedVerb(title.kind))}
                      </span>
                    </span>
                    <time
                      dateTime={new Date(title.finishedAt!).toISOString().slice(0, 10)}
                      className="text-14 whitespace-nowrap text-soft"
                    >
                      {shortDate(title.finishedAt!)}
                    </time>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {months.length === 0 ? (
        <div>
          <p className="type-display text-24">Nothing finished yet</p>
          <p className="mt-2 text-soft">
            Mark a title watched or played, and it moves here from your list.
          </p>
        </div>
      ) : (
        <p className="mt-auto pt-8 text-14 text-soft">Open a title to put it back on your list.</p>
      )}
    </main>
  );
}
