import { connection, type NextRequest } from "next/server";
import { z } from "zod";
import { swipeRequest, type SwipeReply } from "@/lib/domain/swipe-request";
import { fromHere } from "@/lib/from-here";
import { readRound } from "@/lib/list/swipe";
import { sampleMode } from "@/lib/sample-mode";
import { sampleSwipe } from "@/lib/sample/swipe";
import { createClient, signedInId } from "@/lib/supabase/server";

const answer = (status: number, body: SwipeReply = {}) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

/** The newest pile, with your own answers and what you both said yes to. */
export async function GET() {
  await connection();
  // Sample titles have no other phone to hear from.
  if (sampleMode) return answer(404);
  const supabase = await createClient();
  const me = await signedInId(supabase);
  if (!me) return answer(401);
  try {
    return answer(200, { round: await readRound(supabase, me) });
  } catch (error) {
    console.error("The swipe night was not read:", (error as Error).message);
    return answer(502);
  }
}

/** Starts a pile, or saves one answer. Both may be sent twice: an answer is final. */
export async function POST(request: NextRequest) {
  if (!fromHere(request)) return answer(403);
  const asked = swipeRequest.safeParse(await request.json().catch(() => null));
  if (!asked.success) return answer(400);
  if (sampleMode) return answer(200, sampleSwipe(asked.data));

  const supabase = await createClient();
  const me = await signedInId(supabase);
  if (!me) return answer(401);
  try {
    if (asked.data.type === "start") {
      const list = z.uuid().parse((await supabase.rpc("open_list")).data);
      const { error } = await supabase.rpc("start_swipe", { list, titles: asked.data.titles });
      if (error) throw new Error(error.message);
      return answer(200, { round: await readRound(supabase, me) });
    }
    const { round, title, yes } = asked.data;
    const { data, error } = await supabase.rpc("cast_swipe", { round, title, says_yes: yes });
    if (error) throw new Error(error.message);
    return answer(200, { match: data === true });
  } catch (error) {
    // Says what was being done, never which way somebody answered.
    console.error(`Swipe night, ${asked.data.type}:`, (error as Error).message);
    return answer(502);
  }
}
