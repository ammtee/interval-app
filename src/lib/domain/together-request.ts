import { z } from "zod";
import type { Session } from "./session";

const title = z.string().min(1).max(200);
const session = z.string().min(1).max(200);

/** What POST /api/together accepts. */
export const togetherRequest = z.discriminatedUnion("type", [
  /** Joins the session for this title, or opens one. `fresh` ends whatever was running first. */
  z.strictObject({ type: z.literal("join"), title, fresh: z.boolean() }),
  /**
   * `from` is what the phone was showing when it was tapped. If that is no longer so, nothing
   * changes, so a message held up on a bad network cannot undo what came after it.
   */
  z.strictObject({ type: z.literal("play"), session, from: z.enum(["lobby", "paused"]) }),
  z.strictObject({ type: z.literal("pause"), session, from: z.literal("playing") }),
  z.strictObject({ type: z.literal("end"), session }),
]);
export type TogetherRequest = z.infer<typeof togetherRequest>;

/** The session that is open on the list now, which can be for another title. Null when none is. */
export type TogetherReply = {
  session?: Session | null;
  /** Only on sample titles, where there is no database to ask. */
  serverTime?: number;
};
