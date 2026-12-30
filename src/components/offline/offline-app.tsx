"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Both } from "@/components/both/both";
import { Browse } from "@/components/browse/browse";
import { SeeAll } from "@/components/browse/see-all";
import { Credits } from "@/components/credits/credits-page";
import { Finished } from "@/components/finished/finished";
import { Home } from "@/components/home/home";
import { ListProvider } from "@/components/list/list-provider";
import { Notes, Offline } from "@/components/list/notes";
import { BottomBar } from "@/components/nav/bottom-bar";
import { SearchList } from "@/components/search/search-list";
import { SeasonPage } from "@/components/season/season-page";
import { Message } from "@/components/states/message";
import { TitlePage } from "@/components/title/title-page";
import { Tonight } from "@/components/tonight/tonight";
import { mainButton } from "@/components/ui/button";
import { dayOf } from "@/lib/domain/release";
import { readSavedList, type SavedList } from "@/lib/offline/saved-list";
import { offlineScreen, type OfflineScreen } from "@/lib/offline/screens";

/**
 * The app from the copy on this device. The service worker answers with this page, at the address
 * that was asked for, when the server cannot be reached. The page itself holds nothing private.
 */
export function OfflineApp() {
  const [list, setList] = useState<(SavedList & { today: string }) | null | "reading">("reading");
  useEffect(() => {
    void readSavedList()
      .catch(() => null)
      .then((saved) => setList(saved && { ...saved, today: dayOf(Date.now()) }));
  }, []);
  if (list === "reading") return <main aria-busy="true" className="min-h-svh" />;
  if (list === null) {
    return (
      <Message title="You’re offline" action={<Again />}>
        Your list is not saved on this device yet. Open Interval once with a connection, and it will be.
      </Message>
    );
  }
  return (
    <ListProvider
      id={list.id}
      initialTitles={list.titles}
      partner={list.partner}
      joined={list.joined}
      owner={list.owner}
      today={list.today}
      fromDevice
      keep
    >
      <Offline />
      <Screen />
      <Notes />
    </ListProvider>
  );
}

function Screen() {
  const screen = offlineScreen(usePathname());
  if (screen) return draw(screen);
  return (
    <Message
      title="This needs a connection"
      action={
        <>
          <Again />
          <Link href="/browse" className="press flex h-button items-center rounded-button border border-rim px-5 text-16 font-medium">
            Browse your list
          </Link>
        </>
      }
    >
      You can look through your list while you’re offline, but not change it.
    </Message>
  );
}

const tab = (screen: ReactNode) => (
  <>
    {screen}
    <BottomBar />
  </>
);

function draw(screen: OfflineScreen): ReactNode {
  switch (screen.name) {
    case "home": return tab(<Home />);
    case "browse": return tab(<Browse />);
    case "both": return tab(<Both />);
    case "finished": return tab(<Finished />);
    case "all": return <SeeAll />;
    case "search": return <SearchList />;
    case "tonight": return <Tonight />;
    case "title": return <TitlePage id={screen.id} />;
    case "season": return <SeasonPage id={screen.id} />;
    case "credits": return <Credits />;
  }
}

function Again() {
  return (
    <button type="button" onClick={() => window.location.reload()} className={`${mainButton} px-5`}>
      Try again
    </button>
  );
}
