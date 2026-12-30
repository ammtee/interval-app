import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Found } from "@/lib/domain/found";
import { searchGames } from "@/lib/igdb/client";
import { searchTmdb } from "@/lib/tmdb/client";
import { find, mostWaitMs } from "./find";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ cacheLife: () => {} }));
vi.mock("@/lib/igdb/client", () => ({ searchGames: vi.fn() }));
vi.mock("@/lib/tmdb/client", () => ({ searchTmdb: vi.fn() }));

const found = (more: Partial<Found>): Found => ({
  source: "movie", sourceId: 1, title: "Dark", originalTitle: null, kind: "movie", year: 2017,
  language: "de", genreIds: [], posterUrl: null, overview: null, votes: 0, ...more,
});

describe("find", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(searchTmdb).mockResolvedValue([found({})]);
    vi.mocked(searchGames).mockResolvedValue([found({ source: "game", kind: "game", language: null })]);
  });
  it("gives films and games together", async () => {
    const reply = await find("dark");
    expect(reply?.missing).toBeNull();
    expect(reply?.results.map(({ id }) => id)).toEqual(["movie-1", "game-1"]);
  });
  it("still gives films when games fail", async () => {
    vi.mocked(searchGames).mockRejectedValue(new Error("IGDB replied 500"));
    expect(await find("dark")).toMatchObject({ missing: "games", results: [{ id: "movie-1" }] });
  });
  it("still gives games when films fail", async () => {
    vi.mocked(searchTmdb).mockRejectedValue(new Error("TMDB replied 500"));
    expect(await find("dark")).toMatchObject({ missing: "screen", results: [{ id: "game-1" }] });
  });
  it("does not wait long for games when films are there", async () => {
    vi.useFakeTimers();
    vi.mocked(searchGames).mockReturnValue(new Promise(() => {}));
    const reply = find("dark");
    await vi.advanceTimersByTimeAsync(mostWaitMs);
    expect(await reply).toMatchObject({ missing: "games", results: [{ id: "movie-1" }] });
    vi.useRealTimers();
  });
  it("says so when neither answers", async () => {
    vi.mocked(searchTmdb).mockRejectedValue(new Error("no"));
    vi.mocked(searchGames).mockRejectedValue(new Error("no"));
    expect(await find("dark")).toBeNull();
  });
});
