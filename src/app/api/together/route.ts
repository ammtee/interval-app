import { connection, type NextRequest } from "next/server";
import { z } from "zod";
import { togetherRequest, type TogetherReply } from "@/lib/domain/together-request";
import { fromHere } from "@/lib/from-here";
import { changeSession, readSession } from "@/lib/list/together";
import { sampleMode } from "@/lib/sample-mode";
import { sampleSession } from "@/lib/sample/together";
import { createClient, signedInId } from "@/lib/supabase/server";

const answer = (status: number, body: TogetherReply = {}) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

const sampleRoom = (request: NextRequest) => request.cookies.get("sample-room")?.value ?? "shared";

/** The session that is open now, for a phone that heard of a change or came back. */
export async function GET(request: NextRequest) {
  await connection();
  if (sampleMode) {
    return answer(200, { session: sampleSession(sampleRoom(request)), serverTime: Date.now() });
  }
  const supabase = await createClient();
  if (!(await signedInId(supabase))) return answer(401);
  try {
    return answer(200, { session: await readSession(supabase) });
  } catch (error) {
    console.error("Watch together was not read:", (error as Error).message);
    return answer(502);
  }
}

/** Joins, plays, pauses or ends. Each may be sent twice, and always answers with how things are. */
export async function POST(request: NextRequest) {
  if (!fromHere(request)) return answer(403);
  const asked = togetherRequest.safeParse(await request.json().catch(() => null));
  if (!asked.success) return answer(400);
  if (sampleMode) return answer(200, { session: sampleSession(sampleRoom(request), asked.data) });

  const id = z.uuid().safeParse(asked.data.type === "join" ? asked.data.title : asked.data.session);
  if (!id.success) return answer(400);
  const supabase = await createClient();
  if (!(await signedInId(supabase))) return answer(401);
  try {
    return answer(200, { session: await changeSession(supabase, asked.data) });
  } catch (error) {
    console.error(`Watch together, ${asked.data.type}:`, (error as Error).message);
    return answer(502);
  }
}
