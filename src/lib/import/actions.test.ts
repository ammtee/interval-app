import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FoundDetails } from "@/lib/domain/found";
import type { Seed } from "@/lib/domain/match";
import type { Choice } from "@/lib/domain/review";
import { tmdbDetails } from "@/lib/tmdb/client";
import type { Match } from "./files";

/* A pretend list and pretend files, so nothing real is written. */
type Row = { id: string; title: string; tmdb_type: string | null; tmdb_id: number | null; igdb_id: number | null };
const world = vi.hoisted(() => ({
  titles: [] as Row[], wants: [] as string[], wantsFail: false, signedIn: true,
  matches: [] as unknown[], kept: { answers: {} as Record<number, unknown>, unwanted: [] as string[] },
}));

vi.mock("@/lib/art/tint", () => ({ tintOf: async () => "#112233" }));
vi.mock("@/lib/igdb/client", () => ({ gameDetails: vi.fn() }));
vi.mock("@/lib/tmdb/client", () => ({ tmdbDetails: vi.fn() }));
vi.mock("@/lib/sample-mode", () => ({ sampleMode: false }));
vi.mock("./files", () => ({
  importOpen: true,
  readMatches: async () => world.matches,
  readKept: async () => world.kept,
  changeKept: async (change: (kept: typeof world.kept) => typeof world.kept) => { world.kept = change(world.kept); },
}));
vi.mock("@/lib/supabase/server", () => ({
  signedInId: async () => (world.signedIn ? "me" : null),
  createClient: async () => ({
    rpc: async () => ({ data: "11111111-1111-4111-8111-111111111111", error: null }),
    from: (table: string) => ({
      select: () => ({ eq: async () => ({ data: world.titles, error: null }) }),
      insert: (rows: never[]) => {
        if (table === "wants") {
          if (world.wantsFail) return Promise.resolve({ error: { code: "500", message: "no" } });
          world.wants.push(...(rows as { title_id: string }[]).map((row) => row.title_id));
          return Promise.resolve({ error: null });
        }
        const added = (rows as Omit<Row, "id">[]).map((row, at) => ({ ...row, id: `t${world.titles.length + at}` }));
        world.titles.push(...added);
        return { select: async () => ({ data: added, error: null }) };
      },
    }),
  }),
}));

const { addNext, keepAnswer } = await import("./actions");

const seed = (title: string): Seed => ({ title, kind: "movie", region: "hollywood", genre: "Drama", release_year: 2000 });
const details = (id: number): FoundDetails => ({
  source: "movie", sourceId: id, title: `Film ${id}`, originalTitle: null, kind: "movie", year: 2000, language: "en",
  genreIds: [18], posterUrl: null, overview: null, votes: 1, releaseDate: "2000-01-01", imdbId: null, tmdbRating: 7,
  runtimeMin: 100, seasonEpisodes: [], platforms: [], cleanPosterUrl: null, backdropUrl: null, trailerKey: null, keywords: [],
});
const sure = (index: number): Match => ({
  index, seed: seed(`Film ${index}`), sure: `movie-${index}`, reasons: [], candidates: [], details: details(index), tint: "#112233",
});
const doubt = (index: number): Match => ({ ...sure(index), sure: null, details: null, tint: null });
const pick = (id: number): Choice => ({ key: `movie-${id}`, title: "x", year: 2000, kind: "movie", posterUrl: null, overview: null });

describe("adding everything", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    Object.assign(world, { titles: [], wants: [], wantsFail: false, signedIn: true, kept: { answers: {}, unwanted: [] } });
    vi.mocked(tmdbDetails).mockImplementation(async (_, id) => details(id));
  });

  it("goes in steps, wants each once, and never adds twice", async () => {
    world.matches = Array.from({ length: 45 }, (_, at) => sure(at + 1));
    expect(await addNext()).toEqual({ added: 20, total: 45 });
    expect(await addNext()).toEqual({ added: 40, total: 45 });
    expect(await addNext()).toEqual({ added: 45, total: 45 });
    expect(await addNext()).toEqual({ added: 45, total: 45 });
    expect(world.titles).toHaveLength(45);
    expect(new Set(world.wants).size).toBe(45);
  });
  it("adds nothing while an answer is missing", async () => {
    world.matches = [sure(1), doubt(2)];
    expect(await addNext()).toHaveProperty("problem");
    expect(world.titles).toHaveLength(0);
  });
  it("adds both picks, a shared pick once, and nothing that was left out", async () => {
    world.matches = [sure(1), doubt(2), doubt(3), doubt(4)];
    world.kept.answers = { 2: [pick(20), pick(21)], 3: [pick(21), pick(1)], 4: [] };
    expect(await addNext()).toEqual({ added: 3, total: 3 });
    expect(world.titles.map((row) => row.tmdb_id).toSorted()).toEqual([1, 20, 21]);
  });
  it("fills the want bars later if that step failed", async () => {
    world.matches = [sure(1)];
    world.wantsFail = true;
    expect(await addNext()).toHaveProperty("problem");
    world.wantsFail = false;
    expect(await addNext()).toEqual({ added: 1, total: 1 });
    expect(world.wants).toEqual(["t0"]);
  });
  it("saves nothing from a step when a service fails", async () => {
    world.matches = [sure(1), doubt(2)];
    world.kept.answers = { 2: [pick(20)] };
    vi.mocked(tmdbDetails).mockRejectedValue(new Error("TMDB replied 500"));
    expect(await addNext()).toHaveProperty("problem");
    expect(world.titles).toHaveLength(0);
  });
  it("refuses anyone signed out", async () => {
    world.signedIn = false;
    world.matches = [sure(1)];
    expect(await addNext()).toHaveProperty("problem");
    expect(await keepAnswer(1, [pick(1)])).toBe(false);
  });
  it("refuses an answer that is not a real choice", async () => {
    expect(await keepAnswer(1, [{ ...pick(1), key: "movie-1/../../x" }])).toBe(false);
    expect(await keepAnswer(1, [{ ...pick(1), posterUrl: "https://elsewhere.example/a.jpg" }])).toBe(false);
    expect(world.kept.answers).toEqual({});
  });
});
