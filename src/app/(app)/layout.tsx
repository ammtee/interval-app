import { Suspense, type ReactNode } from "react";
import { ListProvider } from "@/components/list/list-provider";
import { NoList } from "@/components/list/no-list";
import { Notes, Offline } from "@/components/list/notes";
import { Removed } from "@/components/list/removed";
import { Worker } from "@/components/offline/worker";
import { PosterFlight } from "@/components/motion/poster-flight";
import { LoadingRows } from "@/components/states/loading";
import { LoadingScreen } from "@/components/states/loading-screen";
import { loadList } from "@/lib/list/load-list";
import { sampleMode } from "@/lib/sample-mode";
import { samplePartner, sampleTitles, sampleToday } from "@/lib/sample/titles";

const extras = (
  <>
    <Removed />
    <Notes />
    <PosterFlight />
    <Worker />
  </>
);

export default function AppLayout({ children }: LayoutProps<"/">) {
  if (sampleMode) {
    return (
      <ListProvider initialTitles={sampleTitles} partner={samplePartner} joined owner today={sampleToday} keep>
        <Offline />
        {children}
        {extras}
      </ListProvider>
    );
  }
  const waiting = (
    <Suspense fallback={<LoadingRows />}>
      <LoadingScreen />
    </Suspense>
  );
  return (
    <Suspense fallback={waiting}>
      <SignedIn>{children}</SignedIn>
    </Suspense>
  );
}

async function SignedIn({ children }: { children: ReactNode }) {
  const list = await loadList();
  if (!list) return <NoList />;
  return (
    <ListProvider
      id={list.id}
      initialTitles={list.titles}
      partner={list.partner}
      joined={list.joined}
      owner={list.owner}
      today={list.today}
      round={list.round}
      openedAt={list.openedAt}
      keep
    >
      <Offline />
      {children}
      {extras}
    </ListProvider>
  );
}
