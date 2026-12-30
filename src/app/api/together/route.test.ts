import type { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

/* The real route on a pretend database with one open session at most, as the real one has. */
const film = "33333333-3333-4333-8333-333333333333";
const other = "44444444-4444-4444-8444-444444444444";
const id = "55555555-5555-4555-8555-555555555555";

type Row = Record<string, unknown> & { state: string; position_ms: number };
const world = vi.hoisted(() => ({
  signedIn: true, row: null as Row | null, clash: false, broken: false, calls: [] as [string, Record<string, unknown>][],
}));
const open = (more: Partial<Row> = {}): Row => ({
  id, title_id: film, state: "lobby", position_ms: 0, starts_at: null,
  created_at: new Date().toISOString().replace("Z", "+00:00"), titles: { runtime_min: 128 }, ...more,
});

vi.mock("server-only", () => ({}));
vi.mock("next/server", async (real) => ({ ...(await real<object>()), connection: async () => {} }));
vi.mock("@/lib/sample-mode", () => ({ sampleMode: false }));
vi.mock("@/lib/supabase/server", () => {
  const query = {
    select: () => query, neq: () => query, limit: () => query,
    maybeSingle: async () => ({ data: world.row, error: world.broken ? { message: "no" } : null }),
  };
  return {
    signedInId: async () => (world.signedIn ? "me" : null),
    createClient: async () => ({
      from: () => query,
      rpc: async (name: string, given: Record<string, unknown>) => {
        world.calls.push([name, given]);
        if (name === "start_session") {
          world.row = open({ title_id: given.target as string });
          if (world.clash) return { data: null, error: { code: "23505", message: "taken" } };
        } else if (given.action === "play") Object.assign(world.row!, { state: "playing", starts_at: new Date(Date.now() + 4000).toISOString() });
        else if (given.action === "pause") Object.assign(world.row!, { state: "paused", starts_at: null });
        else world.row = null;
        return { data: null, error: null };
      },
    }),
  };
});

const { GET, POST } = await import("./route");
async function send(body: unknown, origin: string | null = "https://interval.test") {
  const headers = new Headers({ host: "interval.test", ...(origin && { origin }) });
  const reply = await POST(new Request("https://interval.test/api/together", {
    method: "POST", headers, body: JSON.stringify(body),
  }) as NextRequest);
  return { status: reply.status, body: await reply.json() };
}
const join = (title = film, fresh = false) => send({ type: "join", title, fresh });
const names = () => world.calls.map(([name, given]) => given.action ?? name);

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  Object.assign(world, { signedIn: true, row: null, clash: false, broken: false, calls: [] });
});

describe("who may use it", () => {
  it("nobody signed out, and no other site", async () => {
    expect((await send({ type: "join", title: film, fresh: false }, "https://elsewhere.example")).status).toBe(403);
    world.signedIn = false;
    expect((await join()).status).toBe(401);
    expect((await GET({} as NextRequest)).status).toBe(401);
    expect(world.calls).toEqual([]);
  });
  it("nothing that is not a known request", async () => {
    for (const bad of [null, {}, { type: "join", title: "dark", fresh: false }, { type: "join", title: film },
      { type: "play", session: id }, { type: "pause", session: id, from: "paused" },
      { type: "end", session: id, more: 1 }]) {
      expect((await send(bad)).status, JSON.stringify(bad)).toBe(400);
    }
    expect(world.calls).toEqual([]);
  });
});

describe("opening it", () => {
  it("starts a session, and the second person joins it", async () => {
    expect((await join()).body.session).toMatchObject({ titleId: film, state: "lobby" });
    expect((await join()).body.session).toMatchObject({ id });
    expect(names()).toEqual(["start_session"]);
  });
  it("uses the other one's when both open it at the same moment", async () => {
    world.clash = true;
    expect(await join()).toMatchObject({ status: 200, body: { session: { titleId: film } } });
  });
  it("does not end a film that is under way without asking", async () => {
    world.row = open({ state: "paused", position_ms: 60_000 });
    expect((await join(other)).body.session).toMatchObject({ titleId: film });
    expect(names()).toEqual([]);
    expect((await join(other, true)).body.session).toMatchObject({ titleId: other });
  });
  it("takes over an empty lobby, and a forgotten film", async () => {
    world.row = open();
    expect((await join(other)).body.session).toMatchObject({ titleId: other });
    world.row = open({ state: "playing", starts_at: new Date(Date.now() - 9 * 3_600_000).toISOString() });
    expect((await join(other)).body.session).toMatchObject({ titleId: other, state: "lobby" });
  });
});

describe("the clock", () => {
  it("plays and pauses", async () => {
    world.row = open();
    expect((await send({ type: "play", session: id, from: "lobby" })).body.session.startsAt).toBeGreaterThan(Date.now() + 3000);
    expect((await send({ type: "pause", session: id, from: "playing" })).body.session).toMatchObject({ state: "paused", startsAt: null });
    // The first countdown was cancelled, so this is the lobby again.
    expect((await send({ type: "play", session: id, from: "lobby" })).body.session.state).toBe("playing");
  });
  it("ignores a tap that arrives after things have moved on", async () => {
    world.row = open({ state: "paused", position_ms: 60_000 });
    expect((await send({ type: "play", session: id, from: "lobby" })).body.session.state).toBe("paused");
    expect((await send({ type: "pause", session: other, from: "playing" })).body.session.state).toBe("paused");
    expect(names()).toEqual([]);
  });
  it("ends", async () => {
    world.row = open();
    expect((await send({ type: "end", session: id })).body.session).toBeNull();
    expect((await send({ type: "end", session: id })).body.session).toBeNull();
  });
  it("says so when the database cannot be reached", async () => {
    world.broken = true;
    expect((await join()).status).toBe(502);
  });
});
