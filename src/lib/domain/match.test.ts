import { describe, expect, it } from "vitest";
import type { Found } from "./found.ts";
import { judge, type Seed } from "./match.ts";

const seed = (more: Partial<Seed> = {}): Seed => ({
  title: "The Mask", kind: "movie", region: "hollywood", genre: "Action", release_year: 1994, ...more,
});
let id = 0;
const found = (more: Partial<Found> = {}): Found => ({
  source: "movie", sourceId: (id += 1), title: "The Mask", originalTitle: null, kind: "movie", year: 1994,
  language: "en", genreIds: [28], posterUrl: "https://image.tmdb.org/t/p/original/a.jpg", overview: null, votes: 4000, ...more,
});

describe("judge", () => {
  it("is sure of one exact name, year and kind", () => {
    const right = found();
    const verdict = judge(seed(), [found({ title: "The Mask: City of Angels", year: 1996 }), right]);
    expect(verdict.sure).toBe(`movie-${right.sourceId}`);
    expect(verdict.reasons).toEqual([]);
    expect(verdict.candidates[0]).toBe(right);
  });
  it("ignores capitals, accents and punctuation", () => {
    expect(judge(seed({ title: "Lagaan..." }), [found({ title: "Lagaan" })]).sure).not.toBeNull();
  });
  it("counts the original name", () => {
    expect(judge(seed(), [found({ title: "La Máscara", originalTitle: "The Mask" })]).sure).not.toBeNull();
  });
  it("is still sure when a remake is decades away", () => {
    expect(judge(seed(), [found(), found({ year: 2024, votes: 9000 })]).sure).not.toBeNull();
  });
  it.each([
    ["two of one name and year", seed(), [found(), found({ votes: 3 })], /share this name/],
    ["a year off by one", seed(), [found({ year: 1995 })], /year is different/],
    ["no year at all", seed(), [found({ year: null })], /year is different/],
    ["a better-known one a year apart", seed(), [found({ votes: 2 }), found({ year: 1995 })], /better-known/],
    ["the wrong language", seed(), [found({ language: "hi" })], /language/],
    ["a question in the notes", seed({ check: "Could be the remake." }), [found()], /question/],
    ["another kind", seed(), [found({ kind: "series", source: "tv" })], /name/],
    ["a longer name", seed(), [found({ title: "The Mask Returns" })], /name/],
    ["nothing", seed(), [], /Nothing/],
    ["a match with no artwork", seed(), [found({ posterUrl: null })], /no artwork/],
    ["a far better-known one with a similar name", seed(), [found({ votes: 0 }), found({ title: "Mask", votes: 262 })], /similar name/],
    ["an unsorted title", seed({ kind: "unsorted" }), [found()], /identified/],
  ])("asks about %s", (_, line, results, reason) => {
    const verdict = judge(line, results);
    expect(verdict.sure).toBeNull();
    expect(verdict.reasons.join()).toMatch(reason);
  });
  it("puts a near name in the right year before the same name in the wrong one", () => {
    const film = found({ title: "AVP: The Mask" });
    const game = found({ source: "game", kind: "game", year: 1999, votes: 40 });
    expect(judge(seed(), [game, film]).candidates[0]).toBe(film);
  });
  it("does not ask games about language", () => {
    const game = { kind: "game", region: null } as const;
    expect(judge(seed(game), [found({ ...game, source: "game", language: null })]).sure).not.toBeNull();
  });
  it("shows the same result once", () => {
    const one = found();
    expect(judge(seed(), [one, { ...one }]).candidates).toHaveLength(1);
  });
});
