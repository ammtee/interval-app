import { describe, expect, it } from "vitest";
import { sampleResults, sampleTitles } from "@/lib/sample/titles";
import { findLikely, findOnList, plain, search } from "./search";

describe("search", () => {
  it("finds the pictured results, in the pictured order", () => {
    expect(search(sampleResults, "The Me").slice(0, 5).map((item) => item.title)).toEqual([
      "The Menu", "The Meg", "The Medium", "The Mechanic", "The Messenger",
    ]);
  });
  it("ignores capitals, accents and punctuation", () => {
    expect(plain("  Amélie: The World’s End! ")).toBe("amelie the worlds end");
  });
  it("waits for two letters", () => {
    expect(search(sampleResults, "t")).toEqual([]);
    expect(search(sampleResults, " ")).toEqual([]);
  });
});

describe("duplicates", () => {
  const jersey = sampleTitles.find((title) => title.id === "jersey")!;
  it("finds finished titles too", () => {
    expect(findOnList(sampleTitles, jersey)?.status).toBe("finished");
  });
  it("tells apart titles that share a name but not a year", () => {
    expect(findOnList(sampleTitles, { ...jersey, releaseYear: 2019 })).toBeUndefined();
    expect(findLikely(sampleTitles, { ...jersey, releaseYear: 2019 })?.id).toBe("jersey");
  });
  it("does not warn a title about itself", () => {
    expect(findLikely(sampleTitles, jersey, "jersey")).toBeUndefined();
  });
});
