import { z } from "zod";
import { pileSize, smallestPile, type SwipeRound } from "./swipe";

/** What POST /api/swipe accepts. */
export const swipeRequest = z.discriminatedUnion("type", [
  z.strictObject({
    type: z.literal("start"),
    titles: z.array(z.string().min(1).max(200)).min(smallestPile).max(pileSize)
      .refine((ids) => new Set(ids).size === ids.length),
  }),
  z.strictObject({ type: z.literal("answer"), round: z.uuid(), title: z.string().min(1).max(200), yes: z.boolean() }),
]);
export type SwipeRequest = z.infer<typeof swipeRequest>;

/** What it answers. Nothing here can say that the other person has not said yes, or has said no. */
export type SwipeReply = {
  /** The newest pile, with your own answers. After starting one, and when asked. */
  round?: SwipeRound | null;
  /** True only when both of you said yes to this title. */
  match?: boolean;
};
