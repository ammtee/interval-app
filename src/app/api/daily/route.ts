import { createHash, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { updateRatings } from "@/lib/daily/ratings";
import { refreshTitles } from "@/lib/daily/refresh";
import { sendReminders } from "@/lib/daily/reminders";
import { sendPush } from "@/lib/push/send";
import { sampleMode } from "@/lib/sample-mode";
import { adminClient } from "@/lib/supabase/admin";

/** The most Vercel's free plan allows. */
export const maxDuration = 300;
/** New dates come first, but may not keep the reminders waiting for ever. */
const refreshMs = 120_000;
const ratingsMs = 270_000;

const answer = (status: number, body: object = {}) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
const hash = (text: string) => createHash("sha256").update(text).digest();

function allowed(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization");
  // Compared as hashes of one length, so the time it takes says nothing.
  return Boolean(secret) && given !== null && timingSafeEqual(hash(given), hash(`Bearer ${secret}`));
}

/** Once a day, from vercel.json. Safe to run again. Answers with counts, never with names. */
export async function GET(request: NextRequest) {
  if (!allowed(request)) return answer(401);
  if (sampleMode) return answer(404);

  const started = Date.now();
  const db = adminClient();
  const steps = {
    refresh: () => refreshTitles(db, started, started + refreshMs),
    reminders: () => sendReminders(db, started, sendPush),
    ratings: () => updateRatings(db, started + ratingsMs),
  };
  const report: Record<string, unknown> = {};
  let well = true;
  // In turn, because a date found by the first decides what the second says.
  for (const [name, step] of Object.entries(steps)) {
    try {
      const counts = await step();
      report[name] = counts;
      if (counts.failed > 0) well = false;
    } catch (error) {
      well = false;
      report[name] = "did not run";
      console.error(`The daily ${name} did not run:`, (error as Error).message);
    }
  }
  console.log("Daily job:", JSON.stringify(report));
  return answer(well ? 200 : 500, report);
}
