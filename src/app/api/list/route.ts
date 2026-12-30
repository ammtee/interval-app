import type { NextRequest } from "next/server";
import { saveRequest, type SaveReply } from "@/lib/domain/save-request";
import { saveChange } from "@/lib/list/save-change";
import { sampleMode } from "@/lib/sample-mode";
import { createClient, signedInId } from "@/lib/supabase/server";

const answer = (status: number, body: SaveReply = {}) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

/** Browsers say where a request comes from, and no page can change that. */
function fromHere(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  return origin !== null && URL.canParse(origin) && new URL(origin).host === request.headers.get("host");
}

/**
 * Saves one change to the list. A route rather than a Server Action, because Next sends those one
 * at a time, and because a browser can finish this after the app is closed.
 */
export async function POST(request: NextRequest) {
  if (!fromHere(request)) return answer(403);
  // Sample titles are never saved.
  if (sampleMode) return answer(200);

  const supabase = await createClient();
  const me = await signedInId(supabase);
  if (!me) return answer(401);
  const asked = saveRequest.safeParse(await request.json().catch(() => null));
  if (!asked.success) return answer(400);

  try {
    const outcome = await saveChange(supabase, me, asked.data);
    if (outcome.result === "gone") return answer(410);
    if (outcome.result === "duplicate") return answer(409, { title: outcome.title });
    const { title, unwanted } = outcome;
    return answer(200, { title, unwanted });
  } catch (error) {
    console.error("A change was not saved:", (error as Error).message);
    return answer(502);
  }
}
