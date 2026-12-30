import type { SwipeReply, SwipeRequest } from "@/lib/domain/swipe-request";
import { sampleTitles } from "./titles";

/** Every sample pile has this id. */
const id = "00000000-0000-4000-8000-000000000001";
/** The titles the pretend other person says yes to. */
const theirs = new Set(["klaus", "the-lunchbox"]);

/** Swipe night on sample titles, where nothing is saved. */
export function sampleSwipe(asked: SwipeRequest): SwipeReply {
  if (asked.type === "start") {
    const known = asked.titles.filter((title) => sampleTitles.some((item) => item.id === title));
    return { round: { id, titleIds: known, startedAt: Date.now(), answers: {}, matched: [] } };
  }
  return { match: asked.yes && theirs.has(asked.title) };
}
