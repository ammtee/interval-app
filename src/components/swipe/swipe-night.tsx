"use client";

import { AnimatePresence, domMax, LazyMotion, MotionConfig } from "motion/react";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { useList } from "@/components/list/list-provider";
import { BackLink } from "@/components/nav/back-link";
import { RowPoster } from "@/components/title/poster";
import { RowHeading } from "@/components/title/title-heading";
import { mainButton, outlineButton } from "@/components/ui/button";
import { TwoBars } from "@/components/ui/two-bars";
import { sharedList } from "@/lib/domain/home";
import { partnerWords } from "@/lib/domain/partner";
import { readyTonight } from "@/lib/domain/release";
import { pileLeft, pileOf, smallestPile, type SwipeRound } from "@/lib/domain/swipe";
import { rowFacts, type Title } from "@/lib/domain/title";
import { Match, type Box } from "./match";
import { SwipeCard, type Leaving } from "./swipe-card";

const swipeButton = "press flex h-button-xl flex-1 items-center justify-center rounded-button text-17 font-semibold";

export function SwipeNight() {
  const { joined, swipe } = useList();
  if (!joined) return <NeedsTwo />;
  if (!swipe.open || swipe.round === null) return <NoPile />;
  return <Pile round={swipe.round} />;
}

function Pile({ round }: { round: SwipeRound }) {
  const { titles, partner, swipe } = useList();
  const [leaving, setLeaving] = useState<Leaving>("left");
  /** Where each answered card was, so a match can open from there. */
  const [left, setLeft] = useState<Record<string, Box>>({});
  const cardArea = useRef<HTMLDivElement>(null);

  const pile = pileLeft(round, titles);
  const [current, next] = pile;
  const matched = titles.find((title) => title.id === swipe.unseen);

  const reply = (yes: boolean) => {
    if (!current) return;
    const card = cardArea.current?.querySelector(`[data-card="${CSS.escape(current.id)}"]`);
    const box = card?.getBoundingClientRect();
    if (box) setLeft((now) => ({ ...now, [current.id]: { left: box.left, top: box.top, width: box.width } }));
    setLeaving(yes ? "right" : "left");
    void swipe.reply(round.id, current.id, yes, current.title);
  };
  const again = pileOf(
    titles.filter((title) => title.status === "want" && round.titleIds.includes(title.id)),
  );

  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <main className="relative flex h-svh min-h-150 flex-col overflow-hidden">
          <div className="contents" inert={matched !== undefined}>
            <div className="flex items-center pt-[calc(22px+env(safe-area-inset-top))] pr-2 pl-gutter">
              <h1 className="type-display mr-auto text-32">Swipe night</h1>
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
                <p role="status" className="sr-only">
                  {current.title}
                </p>
                <p
                  role="status"
                  className="mt-5.75 pb-[calc(30px+env(safe-area-inset-bottom))] text-center text-14 text-soft"
                >
                  {pile.length} {pile.length === 1 ? "title" : "titles"} left
                </p>
              </>
            ) : (
              <Done
                matched={round.matched.flatMap((id) => titles.find((title) => title.id === id) ?? [])}
                onAgain={again.length >= smallestPile ? () => swipe.start(again) : undefined}
              />
            )}
          </div>
          {matched && (
            <Match
              title={matched}
              key={matched.id}
              from={left[matched.id] ?? null}
              onKeep={() => round.id && swipe.markSeen(round.id, matched.id)}
            />
          )}
        </main>
      </MotionConfig>
    </LazyMotion>
  );
}

/** The top of the screen, over a few words instead of cards. */
function Words({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <main className="narrow-page min-h-svh px-gutter pb-12">
      <div className="-mr-3 flex items-center justify-between pt-[calc(22px+env(safe-area-inset-top))]">
        <h1 className="type-display text-32">Swipe night</h1>
        <BackLink close fallback="/" />
      </div>
      <p className="type-display mt-8 text-24">{title}</p>
      <p className="mt-2 text-soft">{children}</p>
      {action && <div className="mt-5 flex">{action}</div>}
    </main>
  );
}

function NeedsTwo() {
  const { owner } = useList();
  return (
    <Words
      title="It takes two"
      action={
        owner && (
          <Link href="/settings" className={`${mainButton} px-5`}>
            Send an invite
          </Link>
        )
      }
    >
      You both swipe the same titles, each on your own phone. The other person has not joined your
      list yet.
    </Words>
  );
}

/** Opened by its address, with nothing started today. */
function NoPile() {
  const { titles, today, swipe } = useList();
  const wanted = readyTonight(titles, today);
  const shared = sharedList(wanted);
  const pile = pileOf(shared.length >= smallestPile ? shared : wanted);
  if (pile.length < smallestPile) {
    return (
      <Words
        title="Nothing to swipe yet"
        action={
          <Link href="/add" className={`${mainButton} px-5`}>
            Add a title
          </Link>
        }
      >
        Add a few titles to your list first.
      </Words>
    );
  }
  return (
    <Words
      title="No pile yet today"
      action={
        <button type="button" onClick={() => swipe.start(pile)} className={`${mainButton} px-5`}>
          Start with {pile.length} titles
        </button>
      }
    >
      {shared.length >= smallestPile ? "It starts with what you both want." : "It starts with your newest titles."}{" "}
      You can also choose them in{" "}
      <Link
        href="/tonight"
        className="relative font-medium text-ink underline underline-offset-3 before:absolute before:-inset-x-2 before:-inset-y-3"
      >
        What fits tonight
      </Link>
      .
    </Words>
  );
}

/** The end of the pile. It says nothing about how the other person answered. */
function Done({ matched, onAgain }: { matched: Title[]; onAgain?: () => void }) {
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
      {onAgain && (
        <button type="button" onClick={onAgain} className={`${outlineButton} mt-auto w-full shrink-0`}>
          Swipe these again
        </button>
      )}
    </div>
  );
}
