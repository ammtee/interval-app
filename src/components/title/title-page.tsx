"use client";

import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { useList } from "@/components/list/list-provider";
import { BackLink } from "@/components/nav/back-link";
import { useArrival } from "@/components/motion/poster-flight";
import { mainButton, outlineButton } from "@/components/ui/button";
import { PlayIcon } from "@/components/ui/icons";
import { progressText } from "@/lib/domain/progress";
import { finishedVerb, trailerSearchUrl, type Title } from "@/lib/domain/title";
import { FactColumns } from "./facts";
import { MissingTitle } from "./missing-title";
import { Note } from "./note";
import { TitleHeading } from "./title-heading";
import { WantBars } from "./want-bars";

export function TitlePage({ id }: { id: string }) {
  const { titles } = useList();
  const title = titles.find((item) => item.id === id);
  return title ? <Page title={title} /> : <MissingTitle />;
}

function Page({ title }: { title: Title }) {
  const { setFinished } = useList();
  const { id } = title;
  const main = useArrival(id);

  const finished = title.status === "finished";
  const verb = finishedVerb(title.kind);

  return (
    <main
      ref={main}
      className="relative isolate min-h-svh bg-(--tint) pb-[calc(24px+env(safe-area-inset-bottom))]"
      style={{ "--tint": title.tint ?? "var(--color-ground)" } as CSSProperties}
    >
      <Art title={title} />
      <TopButtons title={title} />
      <div className="px-gutter">
        <div className="relative flex min-h-134.25 flex-col justify-end gap-3.5 pt-24">
          <TitleHeading look="page">{title.title}</TitleHeading>
          <FactColumns title={title} />
        </div>
        <div className="mt-4.25 flex gap-2.5">
          {finished ? (
            <button
              type="button"
              onClick={() => setFinished(id, false)}
              className={`${outlineButton} flex-1`}
            >
              Put it back on your list
            </button>
          ) : (
            <>
              {title.kind !== "game" && (
                <Link href={`/title/${id}/together`} className={`${mainButton} min-w-0 flex-1`}>
                  Watch together
                </Link>
              )}
              <button
                type="button"
                onClick={() => setFinished(id, true)}
                className={title.kind === "game" ? `${mainButton} flex-1` : outlineButton}
              >
                Mark {verb}
              </button>
            </>
          )}
        </div>
        <div className="mt-5.5">
          {finished ? (
            <p role="status" className="text-17 font-semibold">
              You both {verb} this
            </p>
          ) : (
            <WantBars title={title} />
          )}
        </div>
        {!finished && title.seasonEpisodes.length > 0 && (
          <Link
            href={`/title/${id}/season`}
            className="mt-5 -mb-2 flex min-h-13 items-center justify-between border-t border-divide"
          >
            <span className="font-semibold">Episodes</span>
            <span className="text-14 text-on-tint">{progressText(title)}</span>
          </Link>
        )}
        {title.overview && <p className="mt-5 leading-reading">{title.overview}</p>}
        <Note title={title} />
      </div>
    </main>
  );
}

function Art({ title }: { title: Title }) {
  return (
    <div aria-hidden="true" data-art className="art-frame absolute inset-x-0 top-0 -z-10 bg-raised-2">
      {title.posterUrl && (
        <Image
          src={title.posterUrl}
          alt=""
          fill
          sizes="100vw"
          preload
          unoptimized={title.posterUrl.endsWith(".svg")}
          className="object-cover object-[50%_30%]"
        />
      )}
      <div className="art-melt" />
    </div>
  );
}

function TopButtons({ title }: { title: Title }) {
  return (
    <div className="absolute inset-x-3.5 top-[calc(22px+env(safe-area-inset-top))] z-10 flex justify-between">
      <BackLink fallback="/browse" className="rounded-full bg-(--tint)" />
      <a
        href={trailerSearchUrl(title)}
        target="_blank"
        rel="noreferrer"
        className="press flex h-12 items-center gap-2 rounded-full bg-(--tint) pr-4.5 pl-3.5 text-15 font-semibold"
      >
        <PlayIcon className="size-4.5" />
        Trailer
        <span className="sr-only">, opens YouTube</span>
      </a>
    </div>
  );
}
