import { describe, expect, it } from "vitest";
import { parseRating, ratingsIn } from "./ratings.ts";

async function* lines(...all: string[]) { yield* all; }
const heading = "tconst\taverageRating\tnumVotes";

describe("IMDb ratings", () => {
  it("keeps only the titles asked for", async () => {
    const found = await ratingsIn(lines(heading, "tt0000001\t5.7\t2100", "tt0816692\t8.7\t2400000"), new Set(["tt0816692", "tt9"]));
    expect([...found]).toEqual([["tt0816692", { rating: 8.7, votes: 2400000 }]]);
  });
  it("stops if the file has changed shape", async () =>
    await expect(ratingsIn(lines("id\tvotes", "tt1\t1"), new Set(["tt1"]))).rejects.toThrow(/changed/));
  it.each(["", "tt1", "tt1\t\\N\t5", "tt1\t11\t5", "nm1\t5\t5"])("passes over %j", (line) => expect(parseRating(line)).toBeNull());
});
