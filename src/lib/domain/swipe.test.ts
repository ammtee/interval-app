import { describe, expect, it } from "vitest";
import { sampleTitles } from "@/lib/sample/titles";
import { answer, markShown, matches, newMatch, newRound, pileLeft } from "./swipe";

const wanted = sampleTitles.filter((title) => title.status === "want");
const [first, second] = wanted;

describe("swipe night", () => {
  it("takes at most twenty titles", () => {
    expect(newRound(wanted).titleIds).toHaveLength(20);
  });
  it("matches only when both say yes, whoever is first", () => {
    let round = newRound(wanted);
    round = answer(round, "you", first.id, true);
    expect(newMatch(round)).toBeUndefined();
    round = answer(round, "partner", first.id, true);
    expect(newMatch(round)).toBe(first.id);
    round = answer(round, "partner", second.id, true);
    round = answer(round, "you", second.id, false);
    expect(matches(round)).toEqual([first.id]);
  });
  it("shows a match once", () => {
    let round = answer(newRound(wanted), "you", first.id, true);
    round = markShown(answer(round, "partner", first.id, true), first.id);
    expect(newMatch(round)).toBeUndefined();
    expect(matches(round)).toEqual([first.id]);
  });
  it("drops answered and finished titles from the pile", () => {
    const round = answer(newRound(wanted), "you", first.id, false);
    const titles = wanted.map((title) =>
      title.id === second.id ? { ...title, status: "finished" as const } : title,
    );
    expect(pileLeft(round, titles)[0].id).toBe(wanted[2].id);
    expect(pileLeft(round, titles)).toHaveLength(18);
  });
});
