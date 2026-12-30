"use client";

import { useRouter } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { useList } from "@/components/list/list-provider";
import { BackLink } from "@/components/nav/back-link";
import { Fact } from "@/components/title/facts";
import { MissingTitle } from "@/components/title/missing-title";
import { TitleHeading } from "@/components/title/title-heading";
import { mainButton, outlineButton } from "@/components/ui/button";
import { ClockIcon, SeriesIcon, StarIcon } from "@/components/ui/icons";
import { TwoBars } from "@/components/ui/two-bars";
import { FullArt } from "@/components/title/full-art";
import { progressSentence } from "@/lib/domain/partner";
import {
  currentSeason,
  nextEpisode,
  seasonDone,
  seasonProgress,
  tapEpisode,
  watchedNext,
  type ProgressStep,
  type SeasonProgress,
} from "@/lib/domain/progress";
import { formatLength, formatRating, type Title } from "@/lib/domain/title";

export function SeasonPage({ id }: { id: string }) {
  const { bfcacheId } = useRouter();
  const { titles } = useList();
  const title = titles.find((item) => item.id === id);
  if (!title) return <MissingTitle />;
  return <Season key={bfcacheId} title={title} />;
}

function Season({ title }: { title: Title }) {
  const { partner, setProgress, joined } = useList();
  // Stays on a season once it is finished, so the last tap can still be taken back.
  const [season, setSeason] = useState(() => currentSeason(title, joined));
  const seasons = title.seasonEpisodes.length;
  const episodes = title.seasonEpisodes[season - 1] ?? 0;
  const progress = seasonProgress(title, season);
  const save = (step: ProgressStep) => setProgress(title.id, step);

  return (
    <main
      className="relative isolate min-h-svh bg-(--tint) pb-[calc(28px+env(safe-area-inset-bottom))]"
      style={{ "--tint": title.tint ?? "var(--color-ground)" } as CSSProperties}
    >
      <Art title={title} />
      <div className="absolute top-[calc(22px+env(safe-area-inset-top))] left-3.5 z-10">
        <BackLink fallback="/browse" className="rounded-full bg-(--tint)" />
      </div>
      <div className="beside-art px-gutter">
        <div className="flex min-h-101.75 flex-col justify-end gap-2.5 pt-24 laptop:min-h-0 laptop:pt-0">
          <TitleHeading look="page">{title.title}</TitleHeading>
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-1 text-16 font-medium">
            {title.imdbRating !== null && (
              <Fact icon={<StarIcon className="size-4.75" />}>
                <span className="sr-only">IMDb </span>
                {formatRating(title.imdbRating)}
              </Fact>
            )}
            {seasons > 0 && (
              <Fact icon={<SeriesIcon className="size-4.75" strokeWidth={1.8} />}>
                {seasons === 1 ? "1 season" : `Season ${season} of ${seasons}`}
              </Fact>
            )}
            {title.runtimeMin !== null && (
              <Fact icon={<ClockIcon className="size-4.75" strokeWidth={1.8} />}>
                {formatLength(title.runtimeMin)} each
              </Fact>
            )}
          </ul>
        </div>
        {episodes === 0 ? (
          <p className="mt-7 text-on-tint">
            The episodes of this title are not known, so there is nothing to keep count of.
          </p>
        ) : (
          <>
            <div className="mt-7.25 flex gap-4.5">
              <div aria-hidden="true" className="flex gap-2.25">
                <SeasonBar share={progress.you / episodes} />
                <SeasonBar share={progress.partner / episodes} />
              </div>
              <div className="flex min-w-0 flex-col justify-between py-0.5">
                <p className="text-15 leading-6 text-on-tint">
                  You:{" "}
                  <span className="font-semibold text-ink">
                    {progress.you} of {episodes}
                  </span>
                  <br />
                  {partner.label}:{" "}
                  <span className="font-semibold text-ink">
                    {progress.partner} of {episodes}
                  </span>
                </p>
                <p aria-live="polite" className="type-display text-24 leading-6.5">
                  {progressSentence(progress, episodes, partner, joined)}
                </p>
              </div>
            </div>
            <NextStep title={title} season={season} onSave={save} onSeason={setSeason} />
            <Episodes count={episodes} season={season} progress={progress} onSave={save} />
            {seasons > 1 && <Seasons count={seasons} season={season} onSeason={setSeason} />}
          </>
        )}
      </div>
    </main>
  );
}

function SeasonBar({ share }: { share: number }) {
  return (
    <span className="relative block h-33 w-8.5 overflow-hidden rounded-poster after:absolute after:inset-0 after:rounded-poster after:border-2 after:border-ink">
      <span
        className="absolute inset-0.5 origin-bottom bg-ink transition-transform duration-season ease-settle"
        style={{ transform: `scaleY(${Math.min(share, 1)})` }}
      />
    </span>
  );
}

/** The next episode, then the next season, then the end of the series. */
function NextStep({
  title,
  season,
  onSave,
  onSeason,
}: {
  title: Title;
  season: number;
  onSave: (step: ProgressStep) => void;
  onSeason: (season: number) => void;
}) {
  const router = useRouter();
  const { setFinished, cameFromApp, joined } = useList();
  const progress = seasonProgress(title, season);
  const episodes = title.seasonEpisodes[season - 1];

  if (seasonDone(title, season, joined)) {
    if (season < title.seasonEpisodes.length) {
      return (
        <button
          type="button"
          onClick={() => onSeason(season + 1)}
          className={`${mainButton} mt-6.5 w-full`}
        >
          Start season {season + 1}
        </button>
      );
    }
    if (title.status === "finished") return null;
    return (
      <button
        type="button"
        onClick={() => {
          if (!setFinished(title.id, true)) return;
          if (cameFromApp()) router.back();
          else router.replace(`/title/${title.id}`);
        }}
        className={`${mainButton} mt-6.5 w-full`}
      >
        Mark as finished
      </button>
    );
  }

  return (
    <div className="mt-6.5 flex gap-2.5">
      <button
        type="button"
        onClick={() => onSave(watchedNext(progress, season, joined))}
        className={`${mainButton} min-w-0 flex-1`}
      >
        {joined ? "We" : "I"} watched episode {nextEpisode(progress, joined)}
      </button>
      {joined && progress.you < episodes && (
        <button
          type="button"
          aria-label={`Only me, episode ${progress.you + 1}`}
          onClick={() => onSave({ season, step: "me", episode: progress.you + 1 })}
          className={outlineButton}
        >
          Only me
        </button>
      )}
    </div>
  );
}

function Episodes({
  count,
  season,
  progress,
  onSave,
}: {
  count: number;
  season: number;
  progress: SeasonProgress;
  onSave: (step: ProgressStep) => void;
}) {
  const { joined } = useList();
  return (
    <section className="mt-7">
      <div className="mb-2.5 flex items-baseline justify-between">
        <h2 className="text-16 font-semibold">Episodes</h2>
        <p className="text-14 text-on-tint">{joined ? "Tap where you both are" : "Tap where you are"}</p>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: count }, (_, index) => index + 1).map((episode) => {
          const last = progress.you === episode && (!joined || progress.partner === episode);
          return (
            <button
              key={episode}
              type="button"
              aria-label={last ? `Take back episode ${episode}` : `${joined ? "Both watched" : "I watched"} up to episode ${episode}`}
              onClick={() => onSave(tapEpisode(progress, season, episode, joined))}
              className="press flex h-18 flex-col items-center justify-center gap-1.5 rounded-button tile text-16 font-semibold"
            >
              {episode}
              <TwoBars
                you={progress.you >= episode}
                partner={progress.partner >= episode}
                label=""
                className="h-4.25 w-3.5"
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}

function Seasons({
  count,
  season,
  onSeason,
}: {
  count: number;
  season: number;
  onSeason: (season: number) => void;
}) {
  return (
    <section className="mt-7">
      <h2 className="mb-2.5 text-16 font-semibold">Seasons</h2>
      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: count }, (_, index) => index + 1).map((number) => (
          <button
            key={number}
            type="button"
            aria-label={`Season ${number}`}
            aria-pressed={number === season}
            onClick={() => onSeason(number)}
            className="press h-12 rounded-button tile text-16 font-semibold aria-pressed:bg-ink aria-pressed:text-on-ink"
          >
            {number}
          </button>
        ))}
      </div>
    </section>
  );
}

function Art({ title }: { title: Title }) {
  return (
    <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-100 bg-raised-2 laptop:art-frame">
      <FullArt title={title} sizes="(min-width: 900px) 44vw, 100vw" urgent className="object-[50%_62%]" />
      <div className="art-dim top-20 bottom-0 laptop:hidden" />
      <div className="absolute inset-x-0 top-40 h-60.5 bg-linear-to-b from-transparent to-(--tint) laptop:art-melt" />
    </div>
  );
}
