import { describe, expect, it } from "vitest";
import { publicTitles, slugRule } from "./titles";

const row = {
  title: "Dark", kind: "series", region: "international", genre: "Mystery & thriller", release_year: 2017,
  release_label: null, poster_url: null, tint: "#112233", tmdb_rating: 8.4,
};

describe("what friends are sent", () => {
  it("is these fields and no others, whatever the database sends", () => {
    const more = { ...row, note: "secret", imdb_rating: 8.7, imdb_id: "tt5753856", added_by: "x", status: "want", wants: [1], id: "y" };
    const [title] = publicTitles([more]);
    expect(Object.keys(title).sort()).toEqual([
      "genre", "kind", "posterUrl", "region", "releaseLabel", "releaseYear", "tint", "title", "tmdbRating",
    ]);
    expect(JSON.stringify(title)).not.toMatch(/secret|8\.7|tt5753856/);
  });
  it("leaves out a score nobody gave", () => {
    expect(publicTitles([{ ...row, tmdb_rating: 0 }])[0].tmdbRating).toBeNull();
  });
  it("comes from an address nobody can guess", () => {
    expect(slugRule.test("short")).toBe(false);
    expect(slugRule.test("a".repeat(22))).toBe(true);
    expect(slugRule.test("../../etc/passwd-and")).toBe(false);
  });
});
