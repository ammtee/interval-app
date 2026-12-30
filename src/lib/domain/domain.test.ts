import { describe, expect, test } from "vitest";
import { shelves } from "./browse";
import { pickPool, sharedList, shuffle } from "./home";
import { wantHint, wantSentence } from "./partner";
import { formatLength, lengthFact, type Title } from "./title";
import { lineCount, titleSize } from "./title-size";

function make(id: string, extra: Partial<Title> = {}): Title {
  return {
    id,
    title: id,
    kind: "movie",
    region: "hollywood",
    genre: "Drama",
    releaseYear: 2020,
    sourceKey: null,
    releaseDate: null,
    releaseLabel: null,
    status: "want",
    imdbRating: null,
    runtimeMin: null,
    seasonEpisodes: [],
    platforms: [],
    posterUrl: null,
  cleanPosterUrl: null,
  backdropUrl: null,
    tint: null,
    finishedAt: null,
    progress: [],
    moods: [],
    moodsSuggested: true,
    overview: null,
    note: null,
    addedAt: 0,
    wants: { you: null, partner: null },
    ...extra,
  };
}

test("lengths", () => {
  expect(formatLength(169)).toBe("2 h 49");
  expect(formatLength(120)).toBe("2 h");
  expect(formatLength(50)).toBe("50 min");
});

test("the length fact depends on the kind", () => {
  expect(lengthFact(make("a", { runtimeMin: 96 }))).toBe("1 h 36");
  expect(lengthFact(make("a", { kind: "series", seasonEpisodes: [10, 8], runtimeMin: 50 }))).toBe("18 episodes");
  expect(lengthFact(make("a", { kind: "series", runtimeMin: 50 }))).toBe("50 min");
  expect(lengthFact(make("a", { kind: "game", platforms: ["PC"] }))).toBe("PC");
  expect(lengthFact(make("a"))).toBeNull();
});

describe("words for the other person", () => {
  const none = { you: null, partner: null };
  test("follow the chosen pronoun", () => {
    const wants = { ...none, partner: 1 };
    expect(wantSentence(wants, { label: "Her", pronoun: "she" })).toBe("She wants this");
    expect(wantSentence(wants, { label: "Him", pronoun: "he" })).toBe("He wants this");
    expect(wantSentence(wants, { label: "Sam", pronoun: "they" })).toBe("They want this");
  });
  test("a fresh match says it moved", () => {
    const both = { you: 2, partner: 1 };
    const partner = { label: "Her", pronoun: "she" } as const;
    expect(wantHint(both, partner, true)).toBe("Moved to the top of your list");
    expect(wantHint(both, partner, false)).toBe("On the list you share");
  });
});

describe("browse", () => {
  const titles = [
    make("old", { addedAt: 1, imdbRating: 9 }),
    make("new", { addedAt: 3, imdbRating: 7 }),
    make("unrated", { addedAt: 4 }),
    make("anime", { addedAt: 2, region: "anime", genre: "Sports" }),
    make("done", { status: "finished" }),
    make("game", { kind: "game", region: null }),
  ];
  const ids = (list: ReturnType<typeof shelves>) =>
    list.map((shelf) => shelf.titles.map((title) => title.id));

  test("newest first, fullest shelf first, no finished titles", () => {
    expect(ids(shelves(titles, { kind: "movie", region: null, sort: "added" }))).toEqual([
      ["unrated", "new", "old"],
      ["anime"],
    ]);
  });
  test("by rating, with unrated last", () => {
    expect(ids(shelves(titles, { kind: "movie", region: "hollywood", sort: "rating" }))).toEqual([
      ["old", "new", "unrated"],
    ]);
  });
  test("equal ratings go newest first", () => {
    const equal = [make("a", { addedAt: 1, imdbRating: 8 }), make("b", { addedAt: 2, imdbRating: 8 }), make("c", { imdbRating: 9 })];
    expect(ids(shelves(equal, { kind: "movie", region: null, sort: "rating" }))).toEqual([["c", "b", "a"]]);
    expect(equal.map(({ id }) => id)).toEqual(["a", "b", "c"]);
  });
  test("equally full shelves go by name", () => {
    const mixed = [make("s", { genre: "Sports" }), make("a", { genre: "Action" }), make("h", { genre: "Horror" })];
    const names = shelves(mixed, { kind: "movie", region: null, sort: "added" }).map(({ genre }) => genre);
    expect(names).toEqual(["Action", "Horror", "Sports"]);
  });
  test("games ignore the region", () => {
    expect(ids(shelves(titles, { kind: "game", region: "anime", sort: "added" }))).toEqual([["game"]]);
  });
});

describe("home", () => {
  const a = make("a", { wants: { you: 1, partner: 1 } });
  const b = make("b", { wants: { you: 1, partner: 5 } });
  const c = make("c", { wants: { you: 9, partner: null } });

  test("the newest match is first", () => {
    expect(sharedList([a, b, c]).map((title) => title.id)).toEqual(["b", "a"]);
  });
  test("without a match, everything unwatched", () => {
    expect(pickPool([c, make("d", { status: "finished" })], "2026-12-30")).toEqual([c]);
  });
  test("never picks what is not out yet, even when you both want it", () => {
    const soon = make("soon", { releaseYear: 2027, wants: { you: 9, partner: 9 } });
    expect(pickPool([soon, c], "2026-12-30")).toEqual([c]);
    expect(pickPool([soon, a], "2026-12-30")).toEqual([a]);
    expect(sharedList([soon, a])).toEqual([soon, a]);
  });
  test("shuffle never repeats, unless there is one title", () => {
    expect(shuffle([a, b], "a", () => 0)).toBe(b);
    expect(shuffle([a], "a")).toBe(a);
    expect(shuffle([], undefined)).toBeUndefined();
  });
});

describe("title size", () => {
  const options = { sizes: [60, 46, 38, 32, 26, 24] as const, width: 320, preferred: 2, most: 3 };
  test("short titles stay large, as in the pictures", () => {
    expect(titleSize("Interstellar", options)).toBe(60);
    expect(titleSize("Your Lie in April", options)).toBe(60);
  });
  test("the longest title fits three lines", () => {
    const long = "Didn't I Say to Make My Abilities Average in the Next Life";
    const size = titleSize(long, options);
    expect(lineCount(long, size, options.width)).toBeLessThanOrEqual(3);
  });
});
