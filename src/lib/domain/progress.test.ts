import { describe, expect, it } from "vitest";
import { sampleTitles } from "@/lib/sample/titles";
import { progressSentence, type Partner } from "./partner";
import {
  currentSeason,
  nextEpisode,
  progressText,
  seasonProgress,
  setBoth,
  weWatched,
} from "./progress";

const dark = sampleTitles.find((title) => title.id === "dark")!;
const her: Partner = { label: "Her", pronoun: "she" };
const them: Partner = { label: "Sam", pronoun: "they" };

describe("season progress", () => {
  it("starts where the picture does", () => {
    const progress = seasonProgress(dark, 1);
    expect(progress).toEqual({ you: 5, partner: 4 });
    expect(nextEpisode(progress)).toBe(5);
    expect(progressText(dark)).toBe("Season 1, 5 of 10");
  });
  it("moves whoever is behind, and nobody backwards", () => {
    expect(weWatched({ you: 5, partner: 4 })).toEqual({ you: 5, partner: 5 });
    expect(weWatched({ you: 5, partner: 2 })).toEqual({ you: 5, partner: 3 });
    expect(weWatched({ you: 5, partner: 5 })).toEqual({ you: 6, partner: 6 });
  });
  it("sets both at once, and takes back the last one", () => {
    expect(setBoth({ you: 5, partner: 4 }, 8)).toEqual({ you: 8, partner: 8 });
    expect(setBoth({ you: 5, partner: 4 }, 5)).toEqual({ you: 5, partner: 5 });
    expect(setBoth({ you: 1, partner: 1 }, 1)).toEqual({ you: 0, partner: 0 });
  });
  it("opens the first season you have not both finished", () => {
    const done = { you: 10, partner: 10 };
    expect(currentSeason({ ...dark, progress: [done] })).toBe(2);
    expect(currentSeason({ ...dark, progress: [{ you: 10, partner: 9 }] })).toBe(1);
    expect(currentSeason({ ...dark, progress: [done, done, done] })).toBe(3);
  });
});

describe("the sentence beside the bars", () => {
  it("says who is behind, and by how much", () => {
    expect(progressSentence({ you: 5, partner: 4 }, 10, her)).toBe("She’s 1 episode behind");
    expect(progressSentence({ you: 2, partner: 4 }, 10, her)).toBe("You’re 2 episodes behind");
    expect(progressSentence({ you: 5, partner: 4 }, 10, them)).toBe("They’re 1 episode behind");
  });
  it("covers the start, the same place and the end", () => {
    expect(progressSentence({ you: 0, partner: 0 }, 10, her)).toBe("Not started yet");
    expect(progressSentence({ you: 4, partner: 4 }, 10, her)).toBe("You’re both at episode 4");
    expect(progressSentence({ you: 10, partner: 10 }, 10, her)).toBe("You both finished it");
  });
});
