"use client";

import Image from "next/image";
import { useState } from "react";
import type { Title } from "@/lib/domain/title";
import { titleSize } from "@/lib/domain/title-size";

const looks = {
  shelf: {
    box: "w-poster p-3",
    pixels: 138,
    text: 114,
    sizes: [24, 21, 18, 15] as const,
  },
  grid: {
    box: "w-full p-2 laptop:p-3",
    pixels: 176,
    text: 80,
    sizes: [18, 15, 13] as const,
  },
  small: {
    box: "w-poster-small p-2",
    pixels: 92,
    text: 76,
    sizes: [17, 15, 13] as const,
  },
};

const sizeClass = {
  24: "text-24",
  21: "text-21",
  18: "text-18",
  17: "text-17",
  15: "text-15",
  13: "text-13",
};

const rowWidth = { 68: "w-17", 64: "w-16", 56: "w-14" };

/** A poster in a list row. The name is beside it, so a blank one is just a colour. */
export function RowPoster({
  title,
  width,
  eager = false,
}: {
  /** Search results have no id yet, and nowhere to grow to. */
  title: Pick<Title, "posterUrl" | "tint"> & { id?: string };
  width: keyof typeof rowWidth;
  /** For rows that are on screen at once. */
  eager?: boolean;
}) {
  const [missing, setMissing] = useState<string | null>(null);
  return (
    <span
      data-poster={title.id}
      data-tint={title.tint}
      className={`relative block aspect-2/3 shrink-0 overflow-hidden rounded-poster bg-raised-2 ${rowWidth[width]}`}
      style={title.tint ? { backgroundColor: title.tint } : undefined}
    >
      {title.posterUrl && title.posterUrl !== missing && (
        <Image
          src={title.posterUrl}
          alt=""
          fill
          sizes={`${width}px`}
          onError={() => setMissing(title.posterUrl)}
          loading={eager ? "eager" : "lazy"}
          unoptimized={title.posterUrl.endsWith(".svg")}
          className="object-cover"
        />
      )}
    </span>
  );
}

/** A poster, or a blank panel with the title when there is no artwork. Always 2:3. */
export function Poster({
  title,
  look = "shelf",
  eager = false,
}: {
  /** On the friends' page a title has no id, and nowhere to grow to. */
  title: Pick<Title, "title" | "posterUrl" | "tint"> & { id?: string };
  look?: keyof typeof looks;
  /** For posters on screen from the start, so they do not wait. */
  eager?: boolean;
}) {
  const { box, pixels, text, sizes } = looks[look];
  // Without a connection, a poster that is not on this device gives way to the blank one.
  const [missing, setMissing] = useState<string | null>(null);
  if (title.posterUrl && title.posterUrl !== missing) {
    return (
      <span
        data-poster={title.id}
        data-tint={title.tint}
        className={`relative block aspect-2/3 shrink-0 overflow-hidden rounded-poster bg-raised-2 ${box}`}
      >
        <Image
          src={title.posterUrl}
          alt=""
          fill
          sizes={`${pixels}px`}
          onError={() => setMissing(title.posterUrl)}
          loading={eager ? "eager" : "lazy"}
          unoptimized={title.posterUrl.endsWith(".svg")}
          className="object-cover"
        />
      </span>
    );
  }
  const size = titleSize(title.title, { sizes, width: text, preferred: 3, most: 7 });
  return (
    <span
      aria-hidden="true"
      data-poster={title.id}
      data-tint={title.tint}
      className={`type-display flex aspect-2/3 shrink-0 items-end overflow-hidden rounded-poster bg-raised-2 ${box} ${sizeClass[size]}`}
    >
      <span className="min-w-0 wrap-break-word">{title.title}</span>
    </span>
  );
}
