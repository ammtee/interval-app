import type { Title } from "./title";

/** The most titles in one pile. */
export const pileSize = 20;

/** One swipe night. In phase 5 the other person's answers stay on the server until a match. */
export type SwipeRound = {
  titleIds: string[];
  you: Record<string, boolean>;
  partner: Record<string, boolean>;
  /** Matches you have already been shown. */
  shown: string[];
};

export function newRound(titles: Title[]): SwipeRound {
  return {
    titleIds: titles.slice(0, pileSize).map((title) => title.id),
    you: {},
    partner: {},
    shown: [],
  };
}

/** The titles you have not answered yet, in order. Ones finished meanwhile drop out. */
export function pileLeft(round: SwipeRound, titles: Title[]): Title[] {
  return round.titleIds.flatMap((id) => {
    if (id in round.you) return [];
    const title = titles.find((item) => item.id === id);
    return title?.status === "want" ? [title] : [];
  });
}

export function answer(
  round: SwipeRound,
  who: "you" | "partner",
  id: string,
  yes: boolean,
): SwipeRound {
  return { ...round, [who]: { ...round[who], [id]: yes } };
}

/** Titles you both said yes to, in the order of the pile. */
export function matches(round: SwipeRound): string[] {
  return round.titleIds.filter((id) => round.you[id] && round.partner[id]);
}

/** A match that has not been shown yet. It can come long after your own answer. */
export function newMatch(round: SwipeRound): string | undefined {
  return matches(round).find((id) => !round.shown.includes(id));
}

export function markShown(round: SwipeRound, id: string): SwipeRound {
  return { ...round, shown: [...round.shown, id] };
}
