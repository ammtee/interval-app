import type { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Change } from "@/lib/domain/change";
import type { FoundDetails } from "@/lib/domain/found";
import { toRequest } from "@/lib/domain/save-request";
import { sampleTitles } from "@/lib/sample/titles";
import { tmdbDetails } from "@/lib/tmdb/client";

/* The real route and the real saving, on a pretend database, so nothing real is written. */
type Row = Record<string, unknown>;
const me = "11111111-1111-4111-8111-111111111111";
const list = "22222222-2222-4222-8222-222222222222";
const one = "33333333-3333-4333-8333-333333333333";
const two = "44444444-4444-4444-8444-444444444444";

const world = vi.hoisted(() => ({
  signedIn: true, titles: [] as Record<string, unknown>[], wants: [] as string[], wantsFail: 0,
  calls: [] as [string, unknown][],
}));

const empty = {
  region: null, release_year: null, release_date: null, release_label: null, status: "want", finished_at: null,
  imdb_rating: null, runtime_min: null, season_episodes: [], platforms: [], poster_url: null, clean_poster_url: null,
  backdrop_url: null, tint: null, moods: [], moods_suggested: true, overview: null, note: null,
  created_at: "2026-12-30T10:00:00+00:00", tmdb_type: null, tmdb_id: null, igdb_id: null, deleted_at: null,
};

/** Just enough of Supabase's query builder: filters, then one answer when awaited. */
function table(name: string) {
  const filters: ((row: Row) => boolean)[] = [];
  let work: "read" | "insert" | "update" | "delete" = "read";
  let given: Row = {};
  let single = false;
  const clash = (row: Row) =>
    world.titles.some((other) => other !== row && !other.deleted_at && (other.id === row.id ||
      (row.tmdb_id != null && other.tmdb_id === row.tmdb_id && other.tmdb_type === row.tmdb_type)));
  const taken = { data: null, error: { code: "23505", message: "taken" } };
  const run = () => {
    if (name === "wants") {
      if (work === "delete") world.wants = [];
      else if (world.wantsFail > 0) {
        world.wantsFail -= 1;
        return { data: null, error: { code: "500", message: "no" } };
      } else if (world.wants.includes(given.title_id as string)) return taken;
      else world.wants.push(given.title_id as string);
      return { data: null, error: null };
    }
    if (work === "insert") {
      if (clash(given)) return taken;
      world.titles.push({ ...empty, ...given });
      return { data: null, error: null };
    }
    const found = world.titles.filter((row) => filters.every((filter) => filter(row)));
    if (work === "update") {
      if (found.some((row) => row.deleted_at && given.deleted_at === null && clash({ ...row }))) return taken;
      for (const row of found) Object.assign(row, JSON.parse(JSON.stringify(given)));
    }
    const rows = found.map((row) => ({
      ...row, progress: [],
      wants: world.wants.includes(row.id as string) ? [{ user_id: me, created_at: "2026-12-30T10:00:00+00:00" }] : [],
    }));
    return { data: single ? (rows[0] ?? null) : rows, error: null };
  };
  const query = {
    select: () => query,
    insert: (row: Row) => { work = "insert"; given = row; return query; },
    update: (row: Row) => { work = "update"; given = row; return query; },
    delete: () => { work = "delete"; return query; },
    eq: (key: string, value: unknown) => { filters.push((row) => row[key] === value); return query; },
    is: (key: string, value: unknown) => { filters.push((row) => (row[key] ?? null) === value); return query; },
    match: (values: Row) => { filters.push((row) => Object.entries(values).every(([key, value]) => row[key] === value)); return query; },
    maybeSingle: () => { single = true; return query; },
    single: () => { single = true; return query; },
    then: (done: (reply: unknown) => unknown) => Promise.resolve(run()).then(done),
  };
  return query;
}

vi.mock("server-only", () => ({}));
vi.mock("@/lib/art/tint", () => ({ tintOf: async () => "#112233" }));
vi.mock("@/lib/igdb/client", () => ({ gameDetails: vi.fn() }));
vi.mock("@/lib/tmdb/client", () => ({ tmdbDetails: vi.fn() }));
vi.mock("@/lib/sample-mode", () => ({ sampleMode: false }));
vi.mock("@/lib/supabase/server", () => ({
  signedInId: async () => (world.signedIn ? me : null),
  createClient: async () => ({
    from: table,
    rpc: async (name: string, given: unknown) => {
      world.calls.push([name, given]);
      return { data: name === "open_list" ? list : null, error: null };
    },
  }),
}));

const { POST } = await import("./route");

async function send(body: unknown, origin: string | null = "https://interval.test") {
  const headers = new Headers({ host: "interval.test", ...(origin && { origin }) });
  const reply = await POST(new Request("https://interval.test/api/list", {
    method: "POST", headers, body: JSON.stringify(body),
  }) as NextRequest);
  return { status: reply.status, body: await reply.json() };
}

const details: FoundDetails = {
  source: "movie", sourceId: 7, title: "The Meg", originalTitle: null, kind: "movie", year: 2018, language: "en",
  genreIds: [28], posterUrl: "https://image.tmdb.org/a.jpg", overview: "A shark.", votes: 1, releaseDate: "2018-08-09",
  imdbId: "tt4779682", tmdbRating: 6.2, runtimeMin: 113, seasonEpisodes: [], platforms: [], cleanPosterUrl: null,
  backdropUrl: null, trailerKey: null, keywords: [],
};
const row = (more: Row = {}): Row => ({ ...empty, id: one, list_id: list, kind: "movie", genre: "Action", title: "Dark", ...more });

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  Object.assign(world, { signedIn: true, titles: [], wants: [], wantsFail: 0, calls: [] });
  vi.mocked(tmdbDetails).mockReset().mockResolvedValue(details);
});

describe("who may save", () => {
  const change = { type: "remove", id: one };
  it("nobody signed out", async () => {
    world.signedIn = false;
    expect((await send(change)).status).toBe(401);
  });
  it("no other site, and nothing that hides where it is from", async () => {
    expect((await send(change, "https://elsewhere.example")).status).toBe(403);
    expect((await send(change, null)).status).toBe(403);
    expect((await send(change, "null")).status).toBe(403);
  });
  it("nothing that is not a known change", async () => {
    for (const bad of [
      null, {}, { ...change, id: "dark" }, { ...change, list_id: list }, { type: "add", id: one, from: "movie-1/../2" },
      { type: "edit", id: one, details: { imdbRating: 10 } }, { type: "edit", id: one, details: { genre: "Nonsense" } },
      { type: "note", id: one, note: "x".repeat(501) }, { type: "progress", id: one, step: "both", season: 0, episode: 1 },
    ]) expect((await send(bad)).status, JSON.stringify(bad)).toBe(400);
    expect(world.titles).toEqual([]);
  });
});

describe("adding", () => {
  const add = { type: "add", id: one, from: "movie-7" };
  it("looks the details up, and marks it as wanted by you", async () => {
    const { status, body } = await send(add);
    expect(status).toBe(200);
    expect(body.title).toMatchObject({ id: one, title: "The Meg", runtimeMin: 113, tint: "#112233", sourceKey: "movie-7", imdbRating: null });
    expect(body.title.wants.you).toEqual(expect.any(Number));
    expect(world.wants).toEqual([one]);
  });
  it("adds it once when it is sent twice", async () => {
    await send(add);
    expect((await send(add)).status).toBe(200);
    expect(world.titles).toHaveLength(1);
    expect(tmdbDetails).toHaveBeenCalledTimes(1);
  });
  it("shows the one that is there, finished ones too", async () => {
    world.titles = [row({ id: two, tmdb_type: "movie", tmdb_id: 7, status: "finished", finished_at: "2026-12-01T10:00:00+00:00" })];
    const { status, body } = await send(add);
    expect(status).toBe(409);
    expect(body.title).toMatchObject({ id: two, status: "finished" });
  });
  it("knows a film from a series with the same number", async () => {
    world.titles = [row({ id: two, tmdb_type: "tv", tmdb_id: 7 })];
    expect((await send(add)).status).toBe(200);
  });
  it("adds nothing when TMDB does not answer", async () => {
    vi.mocked(tmdbDetails).mockRejectedValue(new Error("TMDB replied 500"));
    expect((await send(add)).status).toBe(502);
    expect(world.titles).toEqual([]);
  });
  it("tries your want twice, then says it is missing", async () => {
    world.wantsFail = 1;
    expect((await send(add)).body.unwanted).toBeUndefined();
    Object.assign(world, { titles: [], wants: [], wantsFail: 2 });
    const { status, body } = await send(add);
    expect(status).toBe(200);
    expect(body).toMatchObject({ unwanted: true, title: { wants: { you: null } } });
  });
  it("by hand, asks no outside service", async () => {
    const title = { ...sampleTitles[0], id: one, sourceKey: null, title: "A film of ours" };
    const { body } = await send(toRequest({ type: "add", id: one, title }));
    expect(body.title).toMatchObject({ title: "A film of ours", sourceKey: null });
    expect(tmdbDetails).not.toHaveBeenCalled();
  });
});

describe("changing", () => {
  const save = (change: Change) => send(toRequest(change));
  beforeEach(() => { world.titles = [row()]; });

  it("saves only what was changed, and a year ends a loose date", async () => {
    world.titles = [row({ release_label: "TBA" })];
    await save({ type: "edit", id: one, details: { genre: "Drama" } });
    expect(world.titles[0]).toMatchObject({ genre: "Drama", title: "Dark", release_label: "TBA" });
    await save({ type: "edit", id: one, details: { releaseYear: 2028 } });
    expect(world.titles[0]).toMatchObject({ release_year: 2028, release_label: null });
  });
  it("finishes, and puts back", async () => {
    await save({ type: "finish", id: one, finished: true, at: 1 });
    expect(world.titles[0].status).toBe("finished");
    await save({ type: "finish", id: one, finished: false, at: 1 });
    expect(world.titles[0].status).toBe("want");
  });
  it("wants, twice without harm, and no longer wants", async () => {
    const want = (wanted: boolean) => save({ type: "want", id: one, wanted, at: 1 });
    expect([(await want(true)).status, (await want(true)).status]).toEqual([200, 200]);
    expect(world.wants).toEqual([one]);
    await want(false);
    expect(world.wants).toEqual([]);
  });
  it("moves whoever is behind, both, or only you", async () => {
    for (const step of ["together", "both", "me"] as const) await save({ type: "progress", id: one, step, season: 1, episode: 5 });
    const where = { target: one, season_no: 1, episode_no: 5 };
    expect(world.calls).toEqual([
      ["watched_together", where],
      ["set_progress", { ...where, for_both: true }],
      ["set_progress", { ...where, for_both: false }],
    ]);
  });
  it("removes and undoes", async () => {
    await save({ type: "remove", id: one });
    expect(world.titles[0].deleted_at).toEqual(expect.any(String));
    expect((await save({ type: "restore", id: one })).status).toBe(200);
    expect(world.titles[0].deleted_at).toBeNull();
  });
  it("does not put back a title that was added again meanwhile", async () => {
    const same = { tmdb_type: "movie", tmdb_id: 7 };
    world.titles = [row({ ...same, deleted_at: "2026-12-30T10:00:00+00:00" }), row({ ...same, id: two })];
    const { status, body } = await save({ type: "restore", id: one });
    expect(status).toBe(409);
    expect(body.title.id).toBe(two);
  });
  it("says so when the other person removed it", async () => {
    world.titles = [row({ deleted_at: "2026-12-30T10:00:00+00:00" })];
    const changes: Change[] = [
      { type: "note", id: one, note: "x" }, { type: "want", id: one, wanted: true, at: 1 },
      { type: "progress", id: one, step: "me", season: 1, episode: 1 }, { type: "edit", id: one, details: { genre: "Drama" } },
    ];
    for (const change of changes) expect((await save(change)).status, change.type).toBe(410);
    expect((await save({ type: "remove", id: one })).status).toBe(200);
  });
});

