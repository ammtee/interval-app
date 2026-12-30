import type { ReactNode } from "react";
import seed from "../../../data/seed.json";
import { Both } from "@/components/both/both";
import { Browse } from "@/components/browse/browse";
import { Finished } from "@/components/finished/finished";
import { Home } from "@/components/home/home";
import { ListProvider } from "@/components/list/list-provider";
import { LoadingBrowse, LoadingHome, LoadingRows } from "@/components/states/loading";
import { Message } from "@/components/states/message";
import { Notice, OfflineNote } from "@/components/states/offline-note";
import { mainButton } from "@/components/ui/button";
import { samplePartner, sampleTitles } from "@/lib/sample/titles";
import { Invite, InviteExpired, Settings, SignIn } from "./account";
import { ImportReview, type Doubt } from "./import-review";
import { PublicPage } from "./public-page";
import { ReceiveAsk, ReceiveLive } from "./receive";

const doubts: Doubt[] = seed.flatMap((item) => {
  const known = item.kind !== "unsorted";
  if (known && !item.check) return [];
  const year = "release_year" in item ? item.release_year : null;
  return [
    {
      title: item.title,
      facts: known ? [year, item.kind === "series" ? "season" : item.kind].filter(Boolean).join(", ") : null,
      check: item.check ?? null,
    },
  ];
});

const withList = (screen: ReactNode, empty = false) => (
  <ListProvider initialTitles={empty ? [] : sampleTitles} partner={samplePartner}>
    {screen}
  </ListProvider>
);

/** Designs waiting for approval. Each is wired up in the phase named beside it. */
export const drafts: Record<string, { name: string; phase: string; screen: ReactNode }> = {
  "sign-in": { name: "Sign in", phase: "Phase 2", screen: <SignIn /> },
  "sign-in-failed": { name: "Sign in, when it fails", phase: "Phase 2", screen: <SignIn problem /> },
  invite: { name: "Partner invite", phase: "Phase 5", screen: <Invite /> },
  "invite-ended": { name: "An invite that has ended", phase: "Phase 5", screen: <InviteExpired /> },
  settings: { name: "Settings", phase: "Phases 2, 5 and 6", screen: <Settings /> },
  public: { name: "What friends see", phase: "Phase 5", screen: <PublicPage /> },
  import: {
    name: "Import review",
    phase: "Phase 3",
    screen: <ImportReview doubts={doubts} sure={seed.length - doubts.length} />,
  },
  "receive-ask": { name: "Being sent a video", phase: "Phase 9", screen: <ReceiveAsk /> },
  "receive-live": { name: "Watching what is sent", phase: "Phase 9", screen: <ReceiveLive /> },
  "receive-lost": { name: "When the video drops", phase: "Phase 9", screen: <ReceiveLive lost /> },
  "loading-home": { name: "Loading, Home", phase: "Phase 2", screen: <LoadingHome /> },
  "loading-browse": { name: "Loading, Browse", phase: "Phase 2", screen: <LoadingBrowse /> },
  "loading-rows": { name: "Loading, lists", phase: "Phase 2", screen: <LoadingRows /> },
  "empty-home": { name: "Empty, Home", phase: "Working now", screen: withList(<Home />, true) },
  "empty-browse": { name: "Empty, Browse", phase: "Working now", screen: withList(<Browse />, true) },
  "empty-both": { name: "Empty, you both want", phase: "Working now", screen: withList(<Both />, true) },
  "empty-finished": { name: "Empty, Finished", phase: "Working now", screen: withList(<Finished />, true) },
  error: {
    name: "Error",
    phase: "Working now",
    screen: (
      <Message
        title="That did not work"
        action={
          <button type="button" className={`${mainButton} px-5`}>
            Try again
          </button>
        }
      >
        Something went wrong on this screen. Your list is safe.
      </Message>
    ),
  },
  offline: {
    name: "Offline",
    phase: "Phase 6",
    screen: withList(
      <>
        <OfflineNote />
        <Browse />
      </>,
    ),
  },
  "offline-change": {
    name: "Offline, when you try to change something",
    phase: "Phase 6",
    screen: withList(
      <>
        <OfflineNote />
        <Both />
        <Notice>You’re offline, so nothing was changed. Try again when you’re back.</Notice>
      </>,
    ),
  },
};
