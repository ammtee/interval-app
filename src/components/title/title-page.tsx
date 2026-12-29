"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { CSSProperties } from "react";
import { useList } from "@/components/list/list-provider";
import { mainButton, outlineButton } from "@/components/ui/button";
import { BackIcon, PlayIcon } from "@/components/ui/icons";
import { trailerSearchUrl, type Title } from "@/lib/domain/title";
import { FactColumns } from "./facts";
import { Note } from "./note";
import { TitleHeading } from "./title-heading";
import { WantBars } from "./want-bars";

export function TitlePage({ id }: { id: string }) {
  const { titles, setFinished } = useList();
  const title = titles.find((item) => item.id === id);
  if (!title) return <MissingTitle />;

  const finished = title.status === "finished";
  const verb = title.kind === "game" ? "played" : "watched";

  return (
    <main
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
                <Link href="/together" className={`${mainButton} min-w-0 flex-1`}>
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
        {title.overview && <p className="mt-5 leading-reading">{title.overview}</p>}
        <Note title={title} />
      </div>
    </main>
  );
}

function Art({ title }: { title: Title }) {
  return (
    <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-130 bg-raised-2">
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
      <div className="absolute inset-x-0 top-75 h-55.5 bg-linear-to-b from-transparent to-(--tint)" />
    </div>
  );
}

function TopButtons({ title }: { title: Title }) {
  const router = useRouter();
  const { cameFromApp } = useList();
  return (
    <div className="absolute inset-x-3.5 top-[calc(22px+env(safe-area-inset-top))] z-10 flex justify-between">
      <Link
        href="/browse"
        aria-label="Back"
        onClick={(event) => {
          // Going back, rather than to a fresh page, keeps the place in the list.
          if (!cameFromApp()) return;
          event.preventDefault();
          router.back();
        }}
        className="press flex size-12 items-center justify-center rounded-full bg-(--tint)"
      >
        <BackIcon />
      </Link>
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

function MissingTitle() {
  return (
    <main className="flex min-h-svh flex-col items-start justify-center gap-3 px-gutter">
      <h1 className="type-display text-32">This title is not on your list</h1>
      <p className="text-soft">It may have been removed.</p>
      <Link href="/browse" className={`mt-3 px-5 ${mainButton}`}>
        Browse your list
      </Link>
    </main>
  );
}
