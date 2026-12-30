import { describe, expect, it } from "vitest";
import { sampleTitles } from "@/lib/sample/titles";
import {
  answer, isFresh, match, meetRound, newRound, pileLeft, pileOf, takeAnswerBack, type SwipeRound,
} from "./swipe";

const wanted = sampleTitles.filter((title) => title.status === "want");
const [first, second, third] = wanted;
const start: SwipeRound = { ...newRound(pileOf(wanted), 1000), id: "pile" };

describe("a pile", () => {
  it("takes at most twenty titles", () => {
    expect(pileOf(wanted)).toHaveLength(20);
  });
  it("drops answered and finished titles", () => {
    const titles = wanted.map((title) =>
      title.id === second.id ? { ...title, status: "finished" as const } : title,
    );
    const left = pileLeft(answer(start, first.id, false), titles);
    expect(left[0].id).toBe(third.id);
    expect(left).toHaveLength(18);
  });
  it("gets a card back when its answer was not saved", () => {
    const round = takeAnswerBack(answer(answer(start, first.id, true), second.id, true), first.id);
    expect(pileLeft(round, wanted)[0].id).toBe(first.id);
    expect(round.answers).toEqual({ [second.id]: true });
  });
  it("is gone on with for a day", () => {
    const hour = 60 * 60 * 1000;
    expect(isFresh(start, 1000 + 23 * hour)).toBe(true);
    expect(isFresh(start, 1000 + 24 * hour)).toBe(false);
    expect(isFresh(null, 0)).toBe(false);
  });
});

describe("hearing from the database", () => {
  it("keeps an answer that is still on its way", () => {
    const mine = answer(start, first.id, true);
    expect(meetRound(mine, start)?.answers).toEqual({ [first.id]: true });
  });
  it("learns of a match once", () => {
    const mine = match(answer(start, first.id, true), first.id);
    const heard = meetRound(mine, { ...start, matched: [first.id, second.id] });
    expect(heard?.matched).toEqual([first.id, second.id]);
    expect(match(mine, first.id)).toBe(mine);
  });
  it("moves to a newer pile, without the old answers", () => {
    const newer = { ...start, id: "newer" };
    expect(meetRound(answer(start, first.id, true), newer)).toBe(newer);
  });
  it("does not go back to an older pile", () => {
    expect(meetRound(start, { ...start, id: "older", startedAt: 500 })).toBe(start);
  });
  it("stays when there is nothing to hear", () => {
    expect(meetRound(start, null)).toBe(start);
    expect(meetRound(null, null)).toBeNull();
  });
});
