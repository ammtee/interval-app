import type { NextRequest } from "next/server";
import { z } from "zod";
import { fromHere } from "@/lib/from-here";
import { device } from "@/lib/push/message";
import { sampleMode } from "@/lib/sample-mode";
import { createClient, signedInId } from "@/lib/supabase/server";

const answer = (status: number) => new Response(null, { status, headers: { "cache-control": "no-store" } });

/** Turns reminders on for this device. Asking again does no harm. */
export async function POST(request: NextRequest) {
  if (!fromHere(request)) return answer(403);
  if (sampleMode) return answer(204);
  const db = await createClient();
  const me = await signedInId(db);
  if (!me) return answer(401);
  const asked = device.safeParse(await request.json().catch(() => null));
  if (!asked.success) return answer(400);
  const { endpoint, keys } = asked.data;

  const { error } = await db.from("push_subscriptions").insert({ endpoint, ...keys });
  if (!error) return answer(204);
  // There already. If it is not this person's, the access rules hide it, and nothing is found.
  const mine = await db.from("push_subscriptions").update(keys).eq("endpoint", endpoint).eq("user_id", me).select("endpoint");
  if (mine.error) {
    console.error("A device was not saved:", mine.error.message);
    return answer(502);
  }
  return answer(mine.data.length === 1 ? 204 : 409);
}

/** Turns them off for this device. */
export async function DELETE(request: NextRequest) {
  if (!fromHere(request)) return answer(403);
  if (sampleMode) return answer(204);
  const db = await createClient();
  const me = await signedInId(db);
  if (!me) return answer(401);
  const asked = z.object({ endpoint: z.string().max(1000) }).safeParse(await request.json().catch(() => null));
  if (!asked.success) return answer(400);
  const { error } = await db.from("push_subscriptions").delete().eq("endpoint", asked.data.endpoint).eq("user_id", me);
  return answer(error ? 502 : 204);
}
