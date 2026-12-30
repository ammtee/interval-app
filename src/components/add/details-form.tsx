"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useList } from "@/components/list/list-provider";
import { BackLink } from "@/components/nav/back-link";
import { mainButton } from "@/components/ui/button";
import { Chips, Segments } from "@/components/ui/filters";
import {
  genresFor,
  mostMoods,
  moods,
  regions,
  suggestMoods,
  type Details,
} from "@/lib/domain/categories";
import { findLikely } from "@/lib/domain/search";
import { rowFacts, type TitleKind } from "@/lib/domain/title";

const kinds = [
  { value: "movie", label: "Movie" },
  { value: "series", label: "Season" },
  { value: "game", label: "Game" },
] as const;

const regionNames = regions.map((region) => region.label);

type DetailsFormProps = {
  heading: string;
  action: string;
  initial: Details;
  /** The title being changed, so it does not warn about itself. */
  id?: string;
  onSave: (details: Details) => void;
};

/** Everything the owner decides about a title. For adding by hand and for changing details. */
export function DetailsForm({ heading, action, initial, id, onSave }: DetailsFormProps) {
  const { titles } = useList();
  const [details, setDetails] = useState(initial);
  const [year, setYear] = useState(initial.releaseYear?.toString() ?? "");
  const [tried, setTried] = useState(false);
  const nameField = useId();
  const yearField = useId();

  const releaseYear = year === "" ? null : Number(year);
  const missingName = details.title.trim() === "";
  const badYear = year !== "" && (!/^\d{4}$/.test(year) || Number(year) < 1880 || Number(year) > 2200);
  const missingGenre = details.genre === "";
  const missingRegion = details.kind !== "game" && details.region === null;
  const likely = missingName ? undefined : findLikely(titles, { ...details, releaseYear }, id);

  const change = (update: Partial<Details>) => setDetails((current) => ({ ...current, ...update }));

  const setKind = (kind: TitleKind) => {
    const genre = genresFor(kind).includes(details.genre) ? details.genre : "";
    change({ kind, genre, region: kind === "game" ? null : details.region });
  };

  const setGenre = (genre: string) =>
    change({ genre, ...(details.moodsSuggested ? { moods: suggestMoods(genre) } : {}) });

  return (
    <form
      noValidate
      className="narrow-page flex min-h-svh flex-col px-gutter"
      onSubmit={(event) => {
        event.preventDefault();
        if (missingName || badYear || missingGenre || missingRegion) {
          flushSync(() => setTried(true));
          goToFirstProblem(event.currentTarget);
          return;
        }
        onSave({ ...details, title: details.title.trim(), releaseYear });
      }}
    >
      <div className="-mr-3 flex items-center justify-between pt-[calc(22px+env(safe-area-inset-top))]">
        <h1 className="type-display text-32">{heading}</h1>
        <BackLink close fallback="/" />
      </div>
      <div className="mt-4 flex flex-col gap-6 pb-8">
        <div data-field>
          <label htmlFor={nameField} className="block text-14 text-soft">
            Name
          </label>
          <input
            id={nameField}
            value={details.title}
            maxLength={200}
            autoComplete="off"
            aria-invalid={tried && missingName}
            aria-describedby={`${nameField}-note`}
            onChange={(event) => change({ title: event.target.value })}
            className="type-display mt-1 block h-14 w-full border-b-2 border-ink bg-transparent text-26 outline-none"
          />
          <div id={`${nameField}-note`} role="status" className="text-14">
            {tried && missingName && <Problem>Give it a name</Problem>}
            {likely && (
              <p className="pt-2.5 text-soft">
                You already have{" "}
                <Link
                  href={`/title/${likely.id}`}
                  className="relative font-semibold text-ink underline underline-offset-3 before:absolute before:-inset-3"
                >
                  {likely.title}
                </Link>{" "}
                ({rowFacts(likely, likely.status === "finished" ? "finished" : "on your list")}).
              </p>
            )}
          </div>
        </div>
        <Group title="Kind">
          <Segments label="Kind" options={kinds} value={details.kind} onChange={setKind} />
        </Group>
        <div data-field>
          <label htmlFor={yearField} className="block text-16 font-semibold">
            Year
          </label>
          <input
            id={yearField}
            value={year}
            inputMode="numeric"
            maxLength={4}
            autoComplete="off"
            aria-invalid={tried && badYear}
            aria-describedby={`${yearField}-note`}
            onChange={(event) => setYear(event.target.value.replace(/\D/g, ""))}
            className="mt-2.5 block h-12 w-28 rounded-button border border-outline bg-transparent px-4 text-16"
          />
          <div id={`${yearField}-note`} role="status">
            {tried && badYear && <Problem>Use four digits, such as 2014</Problem>}
          </div>
        </div>
        {details.kind !== "game" && (
          <Group title="Region" problem={tried && missingRegion ? "Choose a region" : undefined}>
            <Chips
              label="Region"
              options={regionNames}
              chosen={regions.filter((item) => item.value === details.region).map((item) => item.label)}
              onToggle={(label) =>
                change({ region: regions.find((item) => item.label === label)?.value ?? null })
              }
            />
          </Group>
        )}
        <Group title="Genre" problem={tried && missingGenre ? "Choose a genre" : undefined}>
          <Chips
            label="Genre"
            options={genresFor(details.kind)}
            chosen={[details.genre]}
            onToggle={setGenre}
          />
        </Group>
        <Group
          title="Moods"
          hint={details.moodsSuggested && details.moods.length > 0 ? "Suggested" : "Up to three"}
        >
          <Chips
            label="Moods, up to three"
            options={moods}
            chosen={details.moods}
            full={details.moods.length >= mostMoods}
            onToggle={(mood) =>
              change({
                moodsSuggested: false,
                moods: details.moods.includes(mood)
                  ? details.moods.filter((item) => item !== mood)
                  : [...details.moods, mood],
              })
            }
          />
        </Group>
      </div>
      <div className="sticky bottom-0 mt-auto bg-ground pt-3 pb-[calc(26px+env(safe-area-inset-bottom))]">
        <button type="submit" className={`${mainButton} w-full`}>
          {likely && id === undefined ? "Add it anyway" : action}
        </button>
      </div>
    </form>
  );
}

/** The button is always in view, but what it is waiting for may not be. */
function goToFirstProblem(form: HTMLFormElement) {
  const field = form.querySelector("[data-problem]")?.closest("[data-field]");
  field?.querySelector<HTMLElement>("input, button")?.focus({ preventScroll: true });
  field?.scrollIntoView({ block: "center" });
}

function Group({
  title,
  hint,
  problem,
  children,
}: {
  title: string;
  hint?: string;
  problem?: string;
  children: ReactNode;
}) {
  return (
    <section data-field>
      <div className="mb-2.5 flex items-baseline justify-between">
        <h2 className="text-16 font-semibold">{title}</h2>
        {hint && <p className="text-14 text-soft">{hint}</p>}
      </div>
      {children}
      <div role="status">{problem && <Problem>{problem}</Problem>}</div>
    </section>
  );
}

function Problem({ children }: { children: string }) {
  return <p data-problem className="pt-2.5 text-14 text-danger">{children}</p>;
}
