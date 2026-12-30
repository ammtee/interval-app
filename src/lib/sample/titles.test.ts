import { expect, test } from "vitest";
import seed from "../../../data/seed.json";
import { shelves } from "@/lib/domain/browse";
import { sharedList } from "@/lib/domain/home";
import { sampleTitles } from "./titles";

test("the sample matches the counts in the pictures", () => {
  const movies = shelves(sampleTitles, { kind: "movie", region: null, sort: "added" });
  expect(movies.slice(0, 3).map((shelf) => [shelf.genre, shelf.titles.length])).toEqual([
    ["Sci-fi", 20],
    ["Romance", 11],
    ["Family & animation", 9],
  ]);
  expect(sharedList(sampleTitles)).toHaveLength(12);
});

test("every title is on the sample list, with the same year and genre", () => {
  for (const title of sampleTitles) {
    const real = seed.find((item) => item.title === title.title && item.kind === title.kind);
    expect(real, title.title).toMatchObject({ genre: title.genre, region: title.region });
    expect(real?.release_year ?? null, title.title).toBe(title.releaseYear);
  }
});

test("addresses are unique", () => {
  expect(new Set(sampleTitles.map((title) => title.id)).size).toBe(sampleTitles.length);
});
