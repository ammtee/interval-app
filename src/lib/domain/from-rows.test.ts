import { describe, expect, it } from "vitest";
import { partnerSchema, titlesFromRows } from "./from-rows";

const me = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";
const row = {
  id: "33333333-3333-4333-8333-333333333333",
  title: "Dark",
  kind: "series",
  region: "international",
  genre: "Mystery & thriller",
  release_year: 2017,
  release_date: "2017-12-01",
  release_label: null,
  tmdb_type: "tv",
  tmdb_id: 70523,
  igdb_id: null,
  status: "want",
  finished_at: null,
  imdb_rating: 8.7,
  runtime_min: 50,
  season_episodes: [10, 8, 8],
  platforms: [],
  poster_url: null,
  clean_poster_url: null,
  backdrop_url: null,
  tint: "#0A1413",
  moods: ["Tense"],
  moods_suggested: true,
  overview: null,
  note: null,
  created_at: "2026-12-30T10:00:00.123456+00:00",
  wants: [{ user_id: other, created_at: "2026-12-30T11:00:00+00:00" }],
  progress: [
    { user_id: other, season: 2, episode: 3 },
    { user_id: me, season: 1, episode: 10 },
  ],
};

describe("titles from the database", () => {
  it("puts the reader on the left, whoever they are", () => {
    const [mine] = titlesFromRows([row], me);
    const [theirs] = titlesFromRows([row], other);
    const at = Date.UTC(2026, 11, 30, 11);
    expect(mine.wants).toEqual({ you: null, partner: at });
    expect(theirs.wants).toEqual({ you: at, partner: null });
    expect(mine.progress).toEqual([{ you: 10, partner: 0 }, { you: 0, partner: 3 }]);
    expect(theirs.progress).toEqual([{ you: 0, partner: 10 }, { you: 3, partner: 0 }]);
  });

  it("reads times, and leaves out seasons nobody started", () => {
    const [title] = titlesFromRows([{ ...row, wants: [], progress: [] }], me);
    expect(title.addedAt).toBe(Date.UTC(2026, 11, 30, 10, 0, 0, 123));
    expect(title.wants).toEqual({ you: null, partner: null });
    expect(title.progress).toEqual([]);
  });

  it("remembers where a title was found, unless it was typed by hand", () => {
    const byHand = { ...row, tmdb_type: null, tmdb_id: null };
    const titles = titlesFromRows([row, byHand, { ...byHand, igdb_id: 9 }], me);
    expect(titles.map((title) => title.sourceKey)).toEqual(["tv-70523", null, "game-9"]);
  });

  it("refuses a row that is not what the app expects", () => {
    expect(() => titlesFromRows([{ ...row, kind: "unsorted" }], me)).toThrow();
  });
});

describe("what you call the other person", () => {
  it("trims the name, and refuses an empty or long one", () => {
    expect(partnerSchema.parse({ label: " Her ", pronoun: "she" }).label).toBe("Her");
    expect(partnerSchema.safeParse({ label: "  ", pronoun: "she" }).success).toBe(false);
    expect(partnerSchema.safeParse({ label: "x".repeat(21), pronoun: "she" }).success).toBe(false);
    expect(partnerSchema.safeParse({ label: "Her", pronoun: "it" }).success).toBe(false);
  });
});
