import { describe, expect, it } from "vitest";
import { sampleResults, sampleTitles } from "@/lib/sample/titles";
import { blend, findLikely, findOnList, plain, search } from "./search";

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
  it("knows a renamed title by its number", () => {
    const renamed = { ...jersey, title: "The cricket one", releaseYear: 2021, sourceKey: "movie-5" };
    expect(findOnList([renamed], { ...jersey, id: "movie-5" })).toBe(renamed);
  });
  it("never takes two different numbers for one title, but knows one typed by hand", () => {
    const found = { ...jersey, id: "movie-6" };
    expect(findOnList([{ ...jersey, sourceKey: "movie-5" }], found)).toBeUndefined();
    expect(findOnList([{ ...jersey, sourceKey: null }], found)?.title).toBe("Jersey");
  });
  it("does not warn a title about itself", () => {
    expect(findLikely(sampleTitles, jersey, "jersey")).toBeUndefined();
  });
});

describe("blend", () => {
  const names = (...titles: string[]) => titles.map((title) => ({ title }));
  it("puts exact names first, then names that start with the words", () => {
    const mixed = blend("dark", names("In the Dark", "Dark"), names("Dark Souls", "Dark"));
    expect(mixed.map(({ title }) => title)).toEqual(["Dark", "Dark", "Dark Souls", "In the Dark"]);
  });
  it("works when one side is empty", () => expect(blend("x", names("X"), [])).toEqual(names("X")));
});
