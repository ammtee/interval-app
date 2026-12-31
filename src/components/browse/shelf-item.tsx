"use client";

import Link from "next/link";
import { useList } from "@/components/list/list-provider";
import { Poster } from "@/components/title/poster";
import { TwoBars } from "@/components/ui/two-bars";
import { wantSentence } from "@/lib/domain/partner";
import { formatRating, releaseText, type Title } from "@/lib/domain/title";

/** The words below, for a shelf to know how tall it will be. */
export const shelfWords = (title: Title, index: number) => ({
  name: [`${index + 1} ${title.title}`, releaseText(title)].filter(Boolean).join(", "),
  score: title.imdbRating === null ? "" : `IMDb ${formatRating(title.imdbRating)}`,
});

/** A numbered poster with its name, for the shelves and for "See all". */
export function ShelfItem({
  title,
  number,
  eager,
  look = "shelf",
}: {
  title: Title;
  number: number;
  eager: boolean;
  look?: "shelf" | "grid";
}) {
  const { partner } = useList();
  const release = releaseText(title);
  const wanted = title.wants.you !== null || title.wants.partner !== null;
  return (
    <Link href={`/title/${title.id}`} className="press flex flex-col gap-2">
      <Poster title={title} look={look} eager={eager} />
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
            className="ml-auto h-3.5 w-2.75"
          />
        )}
      </span>
    </Link>
  );
}
