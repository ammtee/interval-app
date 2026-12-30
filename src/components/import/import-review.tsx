"use client";

import { useState } from "react";
import { mainButton } from "@/components/ui/button";
import { shortestQuery } from "@/lib/domain/search";
import { choiceFromResult, type AddProgress, type Answer, type Answers, type Choice, type Doubt } from "@/lib/domain/review";
import { addNext, keepAnswer } from "@/lib/import/actions";
import { useLiveSearch } from "@/components/search/use-live-search";
import { ChoiceRow } from "./choice-row";

const small =
  "press flex h-12 items-center justify-center rounded-button border px-4 text-15 font-semibold whitespace-nowrap";

/** The titles the import was not sure about. Nothing is added until each has an answer. */
export function ImportReview({ doubts, sure, answers: kept }: { doubts: Doubt[]; sure: number; answers: Answers }) {
  const [answers, setAnswers] = useState(kept);
  const [progress, setProgress] = useState<AddProgress | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const left = doubts.filter(({ index }) => !answers[index]).length;
  const picked = doubts.reduce((sum, { index }) => sum + (answers[index]?.length ?? 0), 0);

  const answer = async (index: number, next: Answer | null) => {
    const before = answers[index];
    const show = (value: Answer | null | undefined) =>
      setAnswers((current) => {
        const next = { ...current };
        if (value) next[index] = value;
        else delete next[index];
        return next;
      });
    show(next);
    setProblem(null);
    if (await keepAnswer(index, next).catch(() => false)) return;
    show(before);
    setProblem("That answer was not kept. Try again.");
  };

  const addAll = async () => {
    setProblem(null);
    setProgress({ added: 0, total: sure + picked });
    for (;;) {
      const step = await addNext().catch(() => ({ problem: "The connection dropped. Nothing was lost. Try again." }));
      if ("problem" in step) {
        setProblem(step.problem);
        setProgress(null);
        return;
      }
      setProgress(step);
      // A full load, because the list is read only when the app opens.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      if (step.added >= step.total) return window.location.assign("/browse");
    }
  };

  const label = progress
    ? `Adding, ${progress.added} of ${progress.total}`
    : left > 0
      ? `${left} left to answer`
      : `Add all ${sure + picked}`;

  const nextLeft = () => {
    const first = doubts.find(({ index }) => !answers[index]);
    const row = first && document.getElementById(`doubt-${first.index}`);
    row?.scrollIntoView({ block: "center" });
    row?.focus({ preventScroll: true });
  };

  return (
    <main className="narrow-page flex min-h-svh flex-col px-gutter">
      <h1 className="type-display pt-[calc(34px+env(safe-area-inset-top))] text-32">Are these right?</h1>
      <p className="mt-2 text-soft">
        {sure} titles are ready. These {doubts.length} could mean something else, so you decide. Tap the right
        one, or more than one if you want both.
      </p>
      <ul className="mt-7 flex flex-col gap-9 pb-8">
        {doubts.map((doubt) => (
          <DoubtRow
            key={doubt.index}
            doubt={doubt}
            answer={answers[doubt.index]}
            locked={progress !== null}
            onAnswer={(next) => answer(doubt.index, next)}
          />
        ))}
      </ul>
      <div className="sticky bottom-0 z-10 mt-auto bg-ground pt-3 pb-[calc(26px+env(safe-area-inset-bottom))]">
        <p role="alert" className={problem ? "pb-3 text-14 text-danger" : ""}>
          {problem}
        </p>
        <button
          type="button"
          disabled={progress !== null}
          onClick={left > 0 ? nextLeft : addAll}
          className={`${mainButton} w-full ${left > 0 || progress ? "bg-raised-2! text-ink!" : ""}`}
        >
          {label}
        </button>
        <p role="status" className="sr-only">
          {label}
        </p>
      </div>
    </main>
  );
}

function DoubtRow({
  doubt,
  answer,
  locked,
  onAnswer,
}: {
  doubt: Doubt;
  answer: Answer | undefined;
  locked: boolean;
  onAnswer: (answer: Answer | null) => void;
}) {
  const { index, title, facts, check, reasons, choices } = doubt;
  const [looking, setLooking] = useState(false);
  const picks = answer ?? [];
  const leftOut = answer?.length === 0;
  // Anything found by searching joins the row, so it can be seen and taken back.
  const shown = [...choices, ...picks.filter((pick) => !choices.some(({ key }) => key === pick.key))];
  const last = picks.at(-1);

  const toggle = (choice: Choice) => {
    const without = picks.filter(({ key }) => key !== choice.key);
    const next = without.length < picks.length ? without : [...picks, choice];
    onAnswer(next.length > 0 ? next : null);
  };

  return (
    <li id={`doubt-${index}`} tabIndex={-1} className="outline-none">
      <fieldset disabled={locked} className="min-w-0">
        <legend className="text-17 font-semibold wrap-break-word">
          {title}
          {facts && <span className="font-normal text-soft">, {facts}</span>}
        </legend>
        <p className="mt-0.5 text-14 text-soft">{check ?? `${reasons.join(". ")}.`}</p>
        {shown.length > 0 && <ChoiceRow choices={shown} picks={picks} onToggle={toggle} />}
        {last?.overview && <p className="mt-3 line-clamp-3 text-14 text-soft">{last.overview}</p>}
        {looking && <Look first={title} picks={picks} onToggle={toggle} />}
        <div className="mt-3 flex gap-2.5">
          <button
            type="button"
            aria-expanded={looking}
            onClick={() => setLooking(!looking)}
            className={`${small} ${shown.length > 0 || looking ? "border-outline" : "border-ink"}`}
          >
            {looking ? "Close search" : shown.length > 0 ? "Find another" : "Look for it"}
          </button>
          <button
            type="button"
            aria-pressed={leftOut}
            onClick={() => onAnswer(leftOut ? null : [])}
            className={`${small} border-transparent text-soft aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-on-ink`}
          >
            {leftOut ? "Left out" : "Leave out"}
          </button>
        </div>
      </fieldset>
    </li>
  );
}

/** The real search, for a title that is not among the choices. */
function Look({ first, picks, onToggle }: { first: string; picks: Answer; onToggle: (choice: Choice) => void }) {
  const [query, setQuery] = useState(first);
  const ready = query.trim().length >= shortestQuery;
  const { results, state, retry, missing } = useLiveSearch(query, ready);
  return (
    <div className="mt-4">
      <label className="block text-14 text-soft">
        Search for a movie, season or game
        <input
          type="search"
          autoFocus
          value={query}
          autoComplete="off"
          enterKeyHint="search"
          onChange={(event) => setQuery(event.target.value)}
          className="mt-1.5 block h-12 w-full appearance-none rounded-button border border-outline bg-transparent px-4 text-16 text-ink"
        />
      </label>
      {ready && results.length > 0 && (
        <ChoiceRow choices={results.slice(0, 20).map(choiceFromResult)} picks={picks} onToggle={onToggle} />
      )}
      <p role="status" className="mt-2 text-14 text-soft">
        {!ready ? "Type at least two letters." : ""}
        {ready && state === "waiting" && "Searching"}
        {ready && state === "idle" && results.length === 0 && "No title by that name."}
        {ready && state === "idle" && missing && ` ${missing === "games" ? "Games" : "Films and series"} could not be searched just now.`}
        {ready && state === "offline" && "You’re offline. Searching needs a connection."}
        {ready && state === "failed" && "The search did not work."}
      </p>
      {ready && (state === "failed" || state === "offline") && (
        <button type="button" onClick={retry} className="press min-h-touch text-15 font-semibold">
          Try again
        </button>
      )}
    </div>
  );
}
