import type { ReactNode } from "react";
import { ReceiveAsk, ReceiveLive } from "./receive";

/** Approved designs that wait for their phase. Delete this folder when phase 9 is built. */
export const drafts: Record<string, { name: string; phase: string; screen: ReactNode }> = {
  "receive-ask": { name: "Being sent a video", phase: "Phase 9", screen: <ReceiveAsk /> },
  "receive-live": { name: "Watching what is sent", phase: "Phase 9", screen: <ReceiveLive /> },
  "receive-lost": { name: "When the video drops", phase: "Phase 9", screen: <ReceiveLive lost /> },
};
