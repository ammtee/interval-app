"use client";

import Link from "next/link";
import { useState } from "react";
import { useList } from "@/components/list/list-provider";
import { useListed } from "@/components/list/use-listed";
import { BackLink } from "@/components/nav/back-link";
import { RowPoster } from "@/components/title/poster";
import { RowHeading } from "@/components/title/title-heading";
import { Segments } from "@/components/ui/filters";
import { TwoBars } from "@/components/ui/two-bars";
import { wantedBy, type Who } from "@/lib/domain/home";
import { wantedHeading } from "@/lib/domain/partner";
import { newRound } from "@/lib/domain/swipe";
import { formatRating, rowFacts, type Title } from "@/lib/domain/title";

export function Both() {
  const { partner, saveRound } = useList();
  const titles = useListed();
  const [who, setWho] = useState<Who>("both");
  const shown = wantedBy(titles, who);

  const bars = (you: boolean, other: boolean) => (
    <TwoBars you={you} partner={other} label="" className="h-4 w-3.25" />
  );

  return (
    <main className="pb-[calc(var(--spacing-nav-clear)+env(safe-area-inset-bottom))]">
      <div className="flex items-start justify-between pt-[calc(22px+env(safe-area-inset-top))] pr-gutter pl-3.5 laptop:pl-9">
        <BackLink fallback="/" />
        {shown.length > 1 && (
          <Link
            href="/swipe"
            onClick={() => saveRound(newRound(shown))}
            className="press flex h-12.5 items-center rounded-button border border-rim px-4.5 text-15 font-semibold"
          >
            Swipe to decide
          </Link>
        )}
      </div>
      <h1 className="type-display mt-3 px-gutter text-46">{wantedHeading(who, partner)}</h1>
      <div className="sticky top-0 z-10 mt-4 bg-ground px-gutter pt-[calc(8px+env(safe-area-inset-top))] pb-4 laptop:*:max-w-120">
        <Segments
          tall
          label="Wanted by"
          value={who}
          onChange={(value) => {
            setWho(value);
            window.scrollTo({ top: 0 });
          }}
          options={[
            { value: "both", label: "Both", icon: bars(true, true) },
            { value: "you", label: "You", icon: bars(true, false) },
            { value: "partner", label: partner.label, icon: bars(false, true) },
          ]}
        />
      </div>
      <ul className="mt-1.5 flex flex-col gap-3.5 px-gutter laptop:grid laptop:grid-cols-2 laptop:gap-x-18 laptop:gap-y-5">
        {shown.map((title, index) => (
          <li key={title.id}>
            <Row title={title} eager={index < 5} />
          </li>
        ))}
      </ul>
      {shown.length === 0 && (
        <div className="px-gutter pt-8">
          <p className="type-display text-24">Nothing here yet</p>
          <p className="mt-2 text-soft">Open a title and tap your bar to say you want it.</p>
        </div>
      )}
    </main>
  );
}

function Row({ title, eager }: { title: Title; eager: boolean }) {
  return (
    <Link href={`/title/${title.id}`} className="press flex items-center gap-4">
      <RowPoster title={title} width={68} eager={eager} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.75">
        <RowHeading>{title.title}</RowHeading>
        <span className="text-14 text-soft">{rowFacts(title, title.genre.toLowerCase())}</span>
      </span>
      {title.imdbRating !== null && (
        <span className="text-right text-13 leading-tight text-soft">
          <span className="block text-18 leading-tight font-semibold text-ink">
            {formatRating(title.imdbRating)}
          </span>
          IMDb
        </span>
      )}
    </Link>
  );
}
