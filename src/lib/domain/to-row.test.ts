import { describe, expect, it } from "vitest";
import type { FoundDetails } from "./found.ts";
import type { Seed } from "./match.ts";
import { toRow } from "./to-row.ts";

const seed: Seed = { title: "Luck", kind: "movie", region: "hollywood", genre: "Family & animation", release_year: 2022 };
const details: FoundDetails = {
  source: "movie", sourceId: 5, title: "LUCK", originalTitle: null, kind: "movie", year: 2022, language: "en",
  genreIds: [16, 35], posterUrl: null, overview: null, votes: 1, releaseDate: "2022-08-05", imdbId: "tt1234567",
  tmdbRating: 7.1, runtimeMin: 105, seasonEpisodes: [], platforms: [], cleanPosterUrl: null, backdropUrl: null,
  trailerKey: null, keywords: [],
};

describe("toRow", () => {
  it("keeps the owner's name, region and genre for the title he wrote", () =>
    expect(toRow(seed, details, "#112233")).toMatchObject({
      title: "Luck", region: "hollywood", genre: "Family & animation", tmdb_type: "movie", tmdb_id: 5, igdb_id: null,
    }));
  it("suggests afresh when he chose another one", () =>
    expect(toRow(seed, { ...details, title: "Luck", year: 2009, language: "hi", genreIds: [28] }, null)).toMatchObject({
      region: "bollywood", genre: "Action", release_year: 2009,
    }));
  it("suggests everything for a title added by searching", () =>
    expect(toRow(null, { ...details, keywords: ["based on true story"] }, null)).toMatchObject({
      title: "LUCK", region: "hollywood", genre: "True story", release_label: null,
    }));
  it("never gives a game a region or a film's genre", () =>
    expect(toRow(seed, { ...details, source: "game", kind: "game", language: null, genreIds: [5] }, null)).toMatchObject({
      region: null, genre: "Shooter", tmdb_type: null, tmdb_id: null, igdb_id: 5,
    }));
  it("keeps a loose date only while there is no real one", () => {
    const loose = { ...seed, release_label: "TBA" };
    expect(toRow(loose, details, null).release_label).toBeNull();
    expect(toRow(loose, { ...details, releaseDate: null }, null).release_label).toBe("TBA");
  });
});
