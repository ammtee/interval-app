"use client";

import { AnimatePresence, domMax, LazyMotion, MotionConfig } from "motion/react";
import Link from "next/link";
import { useRef, useState } from "react";
import { useList } from "@/components/list/list-provider";
import { BackLink } from "@/components/nav/back-link";
import { PretendButton, PretendPartner } from "@/components/pretend/pretend-partner";
import { RowPoster } from "@/components/title/poster";
import { RowHeading } from "@/components/title/title-heading";
import { mainButton, outlineButton } from "@/components/ui/button";
import { TwoBars } from "@/components/ui/two-bars";
import { sharedList } from "@/lib/domain/home";
import { partnerWords } from "@/lib/domain/partner";
import { readyTonight } from "@/lib/domain/release";
import { answer, markShown, matches, newMatch, newRound, pileLeft } from "@/lib/domain/swipe";
import { rowFacts, type Title } from "@/lib/domain/title";
import { Match, type Box } from "./match";
import { SwipeCard, type Leaving } from "./swipe-card";

const swipeButton = "press flex h-button-xl flex-1 items-center justify-center rounded-button text-17 font-semibold";

export function SwipeNight() {
  const { titles, partner, round: saved, saveRound, today } = useList();
  const wanted = readyTonight(titles, today);
  const shared = sharedList(wanted);
  // Opened without choosing titles first: what you both want, or everything.
  const round = saved ?? newRound(shared.length > 1 ? shared : wanted);
  const [leaving, setLeaving] = useState<Leaving>("left");
  const [from, setFrom] = useState<Box | null>(null);
  const cardArea = useRef<HTMLDivElement>(null);

  const pile = pileLeft(round, titles);
  const [current, next] = pile;
  const matched = titles.find((title) => title.id === newMatch(round));

  // Until told otherwise, the pretend partner says yes to every third title.
  const pretendAnswer = (id: string) =>
    round.partner[id] ?? round.titleIds.indexOf(id) % 3 === 2;

  const reply = (yes: boolean) => {
    if (!current) return;
    const card = cardArea.current?.querySelector(`[data-card="${current.id}"]`);
    const box = card?.getBoundingClientRect();
    setFrom(box ? { left: box.left, top: box.top, width: box.width } : null);
    const both = yes && pretendAnswer(current.id);
    setLeaving(both ? "match" : yes ? "right" : "left");
    const withHers = answer(round, "partner", current.id, pretendAnswer(current.id));
    saveRound(answer(withHers, "you", current.id, yes));
  };

  const lateYes = titles.filter((title) => round.you[title.id] && !round.partner[title.id]).at(-1);

  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <main className="relative flex h-svh min-h-150 flex-col overflow-hidden">
          <div className="contents" inert={matched !== undefined}>
            <div className="flex items-center pt-[calc(22px+env(safe-area-inset-top))] pr-2 pl-gutter">
              <h1 className="type-display mr-auto text-32">Swipe night</h1>
              <PretendPartner>
                {current && (
                  <>
                    <PretendButton
                      chosen={pretendAnswer(current.id)}
                      onClick={() => saveRound(answer(round, "partner", current.id, true))}
                    >
                      Yes to {current.title}
                    </PretendButton>
                    <PretendButton
                      chosen={!pretendAnswer(current.id)}
                      onClick={() => saveRound(answer(round, "partner", current.id, false))}
                    >
                      Not tonight to {current.title}
                    </PretendButton>
                  </>
                )}
                {lateYes && (
                  <PretendButton
                    onClick={() => {
                      setFrom(null);
                      saveRound(answer(round, "partner", lateYes.id, true));
                    }}
                  >
                    Say yes, late, to {lateYes.title}
                  </PretendButton>
                )}
              </PretendPartner>
              <BackLink close fallback="/" />
            </div>
            {current ? (
              <>
                <p className="mt-0.5 px-gutter text-15 text-soft">
                  From your own list. You won’t see {partnerWords(partner).whose} answers until you
                  match.
                </p>
                <div
                  ref={cardArea}
                  className="relative mx-auto mt-4.25 min-h-0 w-[calc(100%-48px)] max-w-105 flex-1"
                >
                  <AnimatePresence custom={leaving} initial={false}>
                    {[next, current].map(
                      (title) =>
                        title && (
                          <SwipeCard
                            key={title.id}
                            title={title}
                            front={title === current}
                            onReply={reply}
                          />
                        ),
                    )}
                  </AnimatePresence>
                </div>
                <div className="mx-auto mt-14 flex w-[calc(100%-48px)] max-w-105 gap-3">
                  <button
                    type="button"
                    onClick={() => reply(false)}
                    className={`${swipeButton} border border-rim`}
                  >
                    Not tonight
                  </button>
                  <button
                    type="button"
                    onClick={() => reply(true)}
                    className={`${swipeButton} gap-2.5 bg-ink text-on-ink`}
                  >
                    <TwoBars you partner={false} label="" className="h-4.5 w-3.75" />
                    Yes
                  </button>
                </div>
                <p
                  role="status"
                  className="mt-5.75 pb-[calc(30px+env(safe-area-inset-bottom))] text-center text-14 text-soft"
                >
                  {pile.length} {pile.length === 1 ? "title" : "titles"} left
                </p>
              </>
            ) : (
              <Done
                matched={matches(round).flatMap((id) => titles.find((title) => title.id === id) ?? [])}
                none={round.titleIds.length === 0}
                onAgain={() =>
                  saveRound(newRound(wanted.filter((title) => round.titleIds.includes(title.id))))
                }
              />
            )}
          </div>
          {matched && (
            <Match
              title={matched}
              from={from}
              onKeep={() => saveRound(markShown(round, matched.id))}
            />
          )}
        </main>
      </MotionConfig>
    </LazyMotion>
  );
}

/** The end of the pile. It says nothing about how the other person answered. */
function Done({
  matched,
  none,
  onAgain,
}: {
  matched: Title[];
  none: boolean;
  onAgain: () => void;
}) {
  if (none) {
    return (
      <div className="px-gutter pt-8">
        <p className="type-display text-24">Nothing to swipe yet</p>
        <p className="mt-2 text-soft">Add a few titles to your list first.</p>
        <Link href="/add" className={`${mainButton} mt-5`}>
          Add a title
        </Link>
      </div>
    );
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col px-gutter pt-8 pb-[calc(26px+env(safe-area-inset-bottom))]">
      <p className="type-display text-24">
        {matched.length === 0 ? "No match yet" : "You both said yes to"}
      </p>
      {matched.length === 0 ? (
        <p className="mt-2 text-soft">
          That was the whole pile. A match shows here as soon as you both say yes to the same title.
        </p>
      ) : (
        <ul className="mt-4 flex min-h-0 flex-col gap-3.5 overflow-y-auto">
          {matched.map((title) => (
            <li key={title.id}>
              <Link href={`/title/${title.id}`} className="press flex items-center gap-4">
                <RowPoster title={title} width={68} eager />
                <span className="flex min-w-0 flex-1 flex-col gap-0.75">
                  <RowHeading>{title.title}</RowHeading>
                  <span className="text-14 text-soft">
                    {rowFacts(title, title.genre.toLowerCase())}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <button type="button" onClick={onAgain} className={`${outlineButton} mt-auto w-full shrink-0`}>
        Swipe these again
      </button>
    </div>
  );
}
