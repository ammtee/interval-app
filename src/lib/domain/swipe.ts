import type { Title } from "./title";

/** The most titles in one pile, and the fewest worth swiping. */
export const pileSize = 20;
export const smallestPile = 2;
/** After this, "Swipe to decide" starts a new pile. */
const freshMs = 24 * 60 * 60 * 1000;

/**
 * One swipe night, as one person may know it. There is no place here for the other person's
 * answers: the database keeps them, and tells only when both said yes.
 */
export type SwipeRound = {
  /** Null for the moment before the database has given it one. */
  id: string | null;
  titleIds: string[];
  startedAt: number;
  /** Your own. An answer is final. */
  answers: Record<string, boolean>;
  /** Titles you both said yes to. */
  matched: string[];
};

/** The titles a pile is made of. */
export function pileOf(titles: Title[]): string[] {
  return titles.slice(0, pileSize).map((title) => title.id);
}

export function newRound(titleIds: string[], now: number): SwipeRound {
  return { id: null, titleIds, startedAt: now, answers: {}, matched: [] };
}

/** Whether opening swipe night goes on with this pile, rather than starting another. */
export function isFresh(round: SwipeRound | null, now: number): round is SwipeRound {
  return round !== null && now - round.startedAt < freshMs;
}

/** The titles you have not answered yet, in order. Ones finished meanwhile drop out. */
export function pileLeft(round: SwipeRound, titles: Title[]): Title[] {
  return round.titleIds.flatMap((id) => {
    if (id in round.answers) return [];
    const title = titles.find((item) => item.id === id);
    return title?.status === "want" ? [title] : [];
  });
}

export function answer(round: SwipeRound, id: string, yes: boolean): SwipeRound {
  return { ...round, answers: { ...round.answers, [id]: yes } };
}

/** The answer was not saved, so the card comes back. */
export function takeAnswerBack(round: SwipeRound, id: string): SwipeRound {
  return {
    ...round,
    answers: Object.fromEntries(Object.entries(round.answers).filter(([key]) => key !== id)),
  };
}

export function match(round: SwipeRound, id: string): SwipeRound {
  return round.matched.includes(id) ? round : { ...round, matched: [...round.matched, id] };
}

/**
 * What the database says, over what the phone knows. For the same pile, answers and matches are
 * only ever added, so whatever is still on its way stays.
 */
export function meetRound(mine: SwipeRound | null, theirs: SwipeRound | null): SwipeRound | null {
  if (theirs === null || mine === null) return theirs ?? mine;
  if (mine.id !== theirs.id) {
    // Read before yours was started.
    return mine.id !== null && theirs.startedAt < mine.startedAt ? mine : theirs;
  }
  return {
    ...theirs,
    answers: { ...mine.answers, ...theirs.answers },
    matched: theirs.titleIds.filter((id) => mine.matched.includes(id) || theirs.matched.includes(id)),
  };
}
