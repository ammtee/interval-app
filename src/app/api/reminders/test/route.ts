import type { NextRequest } from "next/server";
import { fromHere } from "@/lib/from-here";
import { sendPush } from "@/lib/push/send";
import { sampleMode } from "@/lib/sample-mode";
import { createClient, signedInId } from "@/lib/supabase/server";

const answer = (status: number, body: object = {}) => Response.json(body, { status, headers: { "cache-control": "no-store" } });
const message = {
  title: "This is a test",
  body: "On release day, a reminder looks like this.",
  picture: null, path: "/settings", tag: "test",
};

/** Sends one to this person's own devices, and to nobody else's. Nothing is written down. */
export async function POST(request: NextRequest) {
  if (!fromHere(request)) return answer(403);
  if (sampleMode) return answer(200, { sent: 1 });
  const db = await createClient();
  const me = await signedInId(db);
  if (!me) return answer(401);
  const { data, error } = await db.from("push_subscriptions").select("endpoint, p256dh, auth").eq("user_id", me);
  if (error) return answer(502);
  try {
    const answers = await Promise.all(data.map((device) => sendPush(device, message, 300)));
    const gone = data.filter((_, index) => answers[index] === "gone").map(({ endpoint }) => endpoint);
    if (gone.length > 0) await db.from("push_subscriptions").delete().in("endpoint", gone).eq("user_id", me);
    const sent = answers.filter((each) => each === "sent").length;
    return answer(sent > 0 ? 200 : 502, { sent });
  } catch (problem) {
    console.error("The test was not sent:", (problem as Error).message);
    return answer(502);
  }
}
