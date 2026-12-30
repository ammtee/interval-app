"use client";

import * as m from "motion/react-m";
import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { FactsRow } from "@/components/title/facts";
import { TitleHeading } from "@/components/title/title-heading";
import type { Title } from "@/lib/domain/title";

/** Where the card was when the match happened. */
export type Box = { left: number; top: number; width: number };

const open = { duration: 0.4, ease: [0.2, 0.8, 0.2, 1] as const };

/** The card opens to the full screen, then the two bars fill together. */
export function Match({
  title,
  from,
  onKeep,
}: {
  title: Title;
  from: Box | null;
  onKeep: () => void;
}) {
  const heading = useRef<HTMLDivElement>(null);
  // The art is drawn at its full size, so it starts scaled down to the card it came from.
  const [artWidth] = useState(() =>
    window.innerWidth < 900
      ? window.innerWidth
      : Math.min(window.innerHeight * 0.6667, window.innerWidth * 0.44),
  );
  useLayoutEffect(() => heading.current?.focus({ preventScroll: true }), []);

  return (
    <m.section
      aria-label="A match"
      initial={{ opacity: from ? 1 : 0 }}
      animate={{ opacity: 1 }}
      transition={open}
      className="absolute inset-0 z-20 flex flex-col justify-end overflow-hidden px-gutter [--tint:var(--color-ground)] laptop:justify-center pb-[calc(34px+env(safe-area-inset-bottom))]"
    >
      <m.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={open}
        className="absolute inset-0 bg-ground"
      />
      <m.div
        aria-hidden="true"
        initial={from ? { x: from.left, y: from.top, scale: from.width / artWidth } : false}
        animate={{ x: 0, y: 0, scale: 1 }}
        transition={open}
        className="absolute inset-x-0 top-0 h-[69.3svh] origin-top-left overflow-hidden bg-raised-2 laptop:art-frame"
        style={{ backgroundColor: title.tint ?? undefined }}
      >
        {title.posterUrl && (
          <Image
            src={title.posterUrl}
            alt=""
            fill
            sizes="100vw"
            loading="eager"
            unoptimized={title.posterUrl.endsWith(".svg")}
            className="object-cover"
          />
        )}
        <div className="absolute inset-x-0 -bottom-px h-90 bg-linear-to-b from-transparent to-ground laptop:art-melt" />
      </m.div>
      <m.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2, delay: 0.2 }}
        className="relative laptop:ml-(--art-width) laptop:max-w-120"
      >
        <div ref={heading} tabIndex={-1} className="flex flex-col gap-3.5 outline-none">
          <div aria-hidden="true" className="flex gap-3">
            <FillingBar />
            <FillingBar />
          </div>
          <p className="text-18 font-semibold">You both said yes</p>
          <TitleHeading look="match" level="h2">
            {title.title}
          </TitleHeading>
          <FactsRow title={title} />
        </div>
        <div className="mt-8.5 flex flex-col gap-2.5">
          <Link
            href={title.kind === "game" ? `/title/${title.id}` : `/title/${title.id}/together`}
            onClick={onKeep}
            className="press flex h-button-lg items-center justify-center rounded-button bg-ink text-17 font-semibold text-on-ink"
          >
            {title.kind === "game" ? "Play tonight" : "Watch together"}
          </Link>
          <button
            type="button"
            onClick={onKeep}
            className="press h-button rounded-button border border-rim text-16 font-medium"
          >
            Keep swiping
          </button>
        </div>
      </m.div>
    </m.section>
  );
}

function FillingBar() {
  return (
    <span className="relative block h-16.5 w-5.25 overflow-hidden rounded-bar after:absolute after:inset-0 after:rounded-bar after:border-3 after:border-ink">
      <m.span
        initial={{ scaleY: 0 }}
        animate={{ scaleY: 1 }}
        transition={{ duration: 0.16, delay: 0.4, ease: "easeOut" }}
        className="absolute inset-0 origin-bottom bg-ink"
      />
    </span>
  );
}
