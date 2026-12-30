import { describe, expect, it } from "vitest";
import { sampleTitles } from "@/lib/sample/titles";
import { progressSentence, type Partner } from "./partner";
import {
  currentSeason,
  nextEpisode,
  progressText,
  seasonDone,
  seasonProgress,
  takeStep,
  tapEpisode,
  watchedNext,
  type SeasonProgress,
} from "./progress";

const dark = sampleTitles.find((title) => title.id === "dark")!;
const her: Partner = { label: "Her", pronoun: "she" };
const them: Partner = { label: "Sam", pronoun: "they" };
const watched = (from: SeasonProgress, joined = true) => takeStep(from, watchedNext(from, 1, joined));
const tapped = (from: SeasonProgress, episode: number, joined = true) =>
  takeStep(from, tapEpisode(from, 1, episode, joined));

describe("season progress", () => {
  it("starts where the picture does", () => {
    const progress = seasonProgress(dark, 1);
    expect(progress).toEqual({ you: 5, partner: 4 });
    expect(nextEpisode(progress, true)).toBe(5);
    expect(progressText(dark, true)).toBe("Season 1, 5 of 10");
  });
  it("moves whoever is behind, and nobody backwards", () => {
    expect(watched({ you: 5, partner: 4 })).toEqual({ you: 5, partner: 5 });
    expect(watched({ you: 5, partner: 2 })).toEqual({ you: 5, partner: 3 });
    expect(watched({ you: 5, partner: 5 })).toEqual({ you: 6, partner: 6 });
  });
  it("sets both at once, and takes back the last one", () => {
    expect(tapped({ you: 5, partner: 4 }, 8)).toEqual({ you: 8, partner: 8 });
    expect(tapped({ you: 5, partner: 4 }, 5)).toEqual({ you: 5, partner: 5 });
    expect(tapped({ you: 1, partner: 1 }, 1)).toEqual({ you: 0, partner: 0 });
  });
  it("gives the same answer when a step is saved twice", () => {
    const from = { you: 5, partner: 2 };
    for (const step of ["together", "both", "me"] as const) {
      const once = takeStep(from, { season: 1, step, episode: 3 });
      expect(takeStep(once, { season: 1, step, episode: 3 })).toEqual(once);
    }
  });
  it("opens the first season you have not both finished", () => {
    const done = { you: 10, partner: 10 };
    expect(currentSeason({ ...dark, progress: [done] }, true)).toBe(2);
    expect(currentSeason({ ...dark, progress: [{ you: 10, partner: 9 }] }, true)).toBe(1);
    expect(currentSeason({ ...dark, progress: [done, done, done] }, true)).toBe(3);
  });
  it("is done only at the last episode, for both", () => {
    const at = (you: number, partner: number) => ({ ...dark, progress: [{ you, partner }] });
    expect(seasonDone(at(10, 9), 1, true)).toBe(false);
    expect(seasonDone(at(10, 10), 1, true)).toBe(true);
  });
});

describe("before the other person joins", () => {
  it("counts only you, and leaves their bar empty", () => {
    const from = { you: 4, partner: 0 };
    expect(nextEpisode(from, false)).toBe(5);
    expect(watched(from, false)).toEqual({ you: 5, partner: 0 });
    expect(tapped(from, 9, false)).toEqual({ you: 9, partner: 0 });
    expect(tapped(from, 4, false)).toEqual({ you: 3, partner: 0 });
    expect(currentSeason({ ...dark, progress: [{ you: 10, partner: 0 }] }, false)).toBe(2);
  });
  it("speaks only of you", () => {
    expect(progressSentence({ you: 5, partner: 0 }, 10, her, false)).toBe("You’re at episode 5");
    expect(progressSentence({ you: 10, partner: 0 }, 10, her, false)).toBe("You finished it");
    expect(progressSentence({ you: 0, partner: 0 }, 10, her, false)).toBe("Not started yet");
  });
});

describe("the sentence beside the bars", () => {
  it("says who is behind, and by how much", () => {
    expect(progressSentence({ you: 5, partner: 4 }, 10, her, true)).toBe("She’s 1 episode behind");
    expect(progressSentence({ you: 2, partner: 4 }, 10, her, true)).toBe("You’re 2 episodes behind");
    expect(progressSentence({ you: 5, partner: 4 }, 10, them, true)).toBe("They’re 1 episode behind");
  });
  it("covers the start, the same place and the end", () => {
    expect(progressSentence({ you: 0, partner: 0 }, 10, her, true)).toBe("Not started yet");
    expect(progressSentence({ you: 4, partner: 4 }, 10, her, true)).toBe("You’re both at episode 4");
    expect(progressSentence({ you: 10, partner: 10 }, 10, her, true)).toBe("You both finished it");
  });
});
