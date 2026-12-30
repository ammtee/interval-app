import type { NextRequest } from "next/server";
import { beforeEach, expect, it, vi } from "vitest";
import { updateRatings } from "@/lib/daily/ratings";
import { refreshTitles } from "@/lib/daily/refresh";
import { sendReminders } from "@/lib/daily/reminders";
import { GET } from "./route";

const admin = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/admin", () => ({ adminClient: admin }));
vi.mock("@/lib/daily/refresh", () => ({ refreshTitles: vi.fn() }));
vi.mock("@/lib/daily/reminders", () => ({ sendReminders: vi.fn() }));
vi.mock("@/lib/daily/ratings", () => ({ updateRatings: vi.fn() }));

const run = (authorization?: string) =>
  GET(new Request("https://interval.test/api/daily", { headers: authorization ? { authorization } : {} }) as NextRequest);

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("CRON_SECRET", "a-long-secret");
  vi.mocked(refreshTitles).mockResolvedValue({ due: 1, done: 1, failed: 0 });
  vi.mocked(sendReminders).mockResolvedValue({ sent: 1, failed: 0, already: 0, gone: 0 });
  vi.mocked(updateRatings).mockResolvedValue({ titles: 1, rated: 1, done: 1, failed: 0 });
});

it("refuses anybody without the secret, before touching the database", async () => {
  for (const given of [undefined, "", "Bearer ", "Bearer wrong", "a-long-secret", "Bearer a-long-secret2"]) {
    expect((await run(given)).status, String(given)).toBe(401);
  }
  expect(admin).not.toHaveBeenCalled();
});
it("refuses everybody when no secret is set", async () => {
  vi.stubEnv("CRON_SECRET", "");
  for (const given of ["Bearer ", "Bearer undefined"]) expect((await run(given)).status).toBe(401);
});
it("runs all three steps", async () => {
  const reply = await run("Bearer a-long-secret");
  expect(reply.status).toBe(200);
  expect(await reply.json()).toMatchObject({ refresh: { done: 1 }, reminders: { sent: 1 }, ratings: { done: 1 } });
});
it("goes on after a step fails, and says so", async () => {
  vi.mocked(refreshTitles).mockRejectedValue(new Error("TMDB replied 500"));
  const reply = await run("Bearer a-long-secret");
  expect(reply.status).toBe(500);
  expect(await reply.json()).toMatchObject({ refresh: "did not run", reminders: { sent: 1 }, ratings: { done: 1 } });
});
