import { describe, expect, it } from "vitest";
import { genresFor } from "./categories.ts";
import { parseFoundKey } from "./found.ts";
import { genreFor, moodsFor, regionFor } from "./suggest.ts";

const film = (language: string, genreIds: number[]) => ({ kind: "movie" as const, language, genreIds });

describe("regionFor", () => {
  it.each([
    ["en", [28], "hollywood"], ["te", [18], "bollywood"], ["ja", [16, 28], "anime"], ["zh", [16], "anime"],
    ["ja", [18], "international"], ["ko", [16], "international"], ["de", [53], "international"],
  ])("%s %j is %s", (language, genres, region) => expect(regionFor(film(language, genres))).toBe(region));
});

describe("genreFor", () => {
  it("passes over vague genres", () => expect(genreFor(film("en", [18, 878]))).toBe("Sci-fi"));
  it("keeps drama when that is all there is", () => expect(genreFor(film("en", [18]))).toBe("Drama"));
  it("does not call anime family", () => expect(genreFor(film("ja", [16, 14]))).toBe("Fantasy"));
  it("knows a true story", () => expect(genreFor(film("en", [18]), ["based on true story"])).toBe("True story"));
  it("always gives one of the owner's genres", () => {
    for (const id of [undefined, 28, 10759, 10402, 10764]) {
      expect(genresFor("movie")).toContain(genreFor(film("en", id ? [id] : [])));
    }
    for (const id of [undefined, 5, 12, 13, 14, 34, 1019]) {
      expect(genresFor("game")).toContain(genreFor({ kind: "game", language: null, genreIds: id ? [id] : [] }));
    }
  });
});

describe("moodsFor", () => {
  it("gives three at most, the genre's first", () => {
    const moods = moodsFor("Horror", film("en", [27, 35]), ["ghost", "falling in love", "grief"]);
    expect(moods).toEqual(["Scary", "Tense", "Funny"]);
  });
  it("uses keywords", () => expect(moodsFor("Drama", film("en", [18]), ["christmas"])).toEqual(["Thoughtful", "Cosy"]));
});

describe("parseFoundKey", () => {
  it("reads a key", () => expect(parseFoundKey("tv-95396")).toEqual({ source: "tv", sourceId: 95396 }));
  it.each(["tv-0", "tv-1/../2", "person-3", "movie-", ""])("refuses %j", (key) => expect(parseFoundKey(key)).toBeNull());
});
