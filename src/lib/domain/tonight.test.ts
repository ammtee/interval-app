import { describe, expect, it } from "vitest";
import { sampleTitles } from "@/lib/sample/titles";
import { fitsTonight, timeLabel, times, usualTonight } from "./tonight";

const names = (change: Partial<typeof usualTonight>) =>
  fitsTonight(sampleTitles, { ...usualTonight, ...change }).map((title) => title.title);

describe("what fits tonight", () => {
  it("gives the eight in the picture, best rated first", () => {
    expect(names({})).toEqual([
      "Dark", "Whiplash", "Your Lie in April", "Klaus", "La La Land", "The Lunchbox", "The Menu",
      "Twisters",
    ]);
  });
  it("counts a series by one episode", () => {
    expect(names({ minutes: 30 })).toEqual(["Your Lie in April"]);
  });
  it("shows unrated titles only when any rating will do", () => {
    expect(names({ minutes: null })).toContain("Stardew Valley");
    expect(names({ minutes: null, rating: 6 })).not.toContain("Stardew Valley");
  });
  it("needs one of the moods, not all of them", () => {
    expect(names({ moods: ["Romantic", "Cosy"] })).toEqual(["Klaus", "La La Land", "The Lunchbox"]);
  });
  it("can keep to what you both want", () => {
    expect(names({ onlyBoth: true })).not.toContain("Whiplash");
  });
  it("writes the times as in the picture", () => {
    expect(times.map(timeLabel)).toEqual(["30 min", "1 h", "1 h 45", "2 h 15", "Any"]);
  });
});
