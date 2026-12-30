"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  Suspense,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Details } from "@/lib/domain/categories";
import type { Partner } from "@/lib/domain/partner";
import { seasonProgress, type SeasonProgress } from "@/lib/domain/progress";
import { plain } from "@/lib/domain/search";
import type { SwipeRound } from "@/lib/domain/swipe";
import type { Title } from "@/lib/domain/title";

type List = {
  titles: Title[];
  partner: Partner;
  changePartner: (partner: Partner) => void;
  /** Adds or takes back the want of the person holding the phone. */
  toggleWant: (id: string) => void;
  /** Adds a title, wanted by the person adding it. Returns its address. */
  addTitle: (details: Details, art?: Pick<Title, "posterUrl" | "tint">) => string;
  changeDetails: (id: string, details: Details) => void;
  setFinished: (id: string, finished: boolean) => void;
  /** Takes a title off the list. It can be put back until the note about it goes. */
  removeTitle: (id: string) => void;
  /** The title that was just removed, if it can still be put back. */
  removed: Title | null;
  undoRemove: () => void;
  forgetRemoved: () => void;
  setProgress: (id: string, season: number, progress: SeasonProgress) => void;
  /** The swipe night in progress, if there is one. */
  round: SwipeRound | null;
  saveRound: (round: SwipeRound) => void;
  setNote: (id: string, note: string) => void;
  /** True once a page has been opened from inside the app, so Back has somewhere to go. */
  cameFromApp: () => boolean;
};

const ListContext = createContext<List | null>(null);

/** Holds the list in memory. Reloading starts again. Phase 2 puts the database behind it. */
export function ListProvider({
  initialTitles,
  partner: initialPartner,
  children,
}: {
  initialTitles: Title[];
  partner: Partner;
  children: ReactNode;
}) {
  const [titles, setTitles] = useState(initialTitles);
  const [partner, changePartner] = useState(initialPartner);
  const [round, saveRound] = useState<SwipeRound | null>(null);
  const [removed, setRemoved] = useState<{ title: Title; index: number } | null>(null);
  const pagesOpened = useRef(0);
  const countPage = useCallback(() => {
    pagesOpened.current += 1;
  }, []);
  const cameFromApp = useCallback(() => pagesOpened.current > 1, []);

  const actions = useMemo(() => {
    const change = (id: string, update: (title: Title) => Partial<Title>) =>
      setTitles((current) =>
        current.map((title) => (title.id === id ? { ...title, ...update(title) } : title)),
      );
    return {
      addTitle: (details: Details, art?: Pick<Title, "posterUrl" | "tint">) => {
        const now = Date.now();
        const id = `${plain(details.title).replaceAll(" ", "-") || "title"}-${now.toString(36)}`;
        const title: Title = {
          releaseLabel: null,
          status: "want",
          finishedAt: null,
          imdbRating: null,
          runtimeMin: null,
          seasonEpisodes: [],
          progress: [],
          platforms: [],
          posterUrl: art?.posterUrl ?? null,
          tint: art?.tint ?? null,
          overview: null,
          note: null,
          ...details,
          id,
          addedAt: now,
          wants: { you: now, partner: null },
        };
        setTitles((current) => [title, ...current]);
        return id;
      },
      changeDetails: (id: string, details: Details) => change(id, () => details),
      toggleWant: (id: string) => {
        const now = Date.now();
        change(id, ({ wants }) => ({
          wants: { ...wants, you: wants.you === null ? now : null },
        }));
      },
      setFinished: (id: string, finished: boolean) => {
        const finishedAt = finished ? Date.now() : null;
        change(id, () => ({ status: finished ? "finished" : "want", finishedAt }));
      },
      setProgress: (id: string, season: number, progress: SeasonProgress) =>
        change(id, (title) => ({
          progress: title.seasonEpisodes.map((_, index) =>
            index === season - 1 ? progress : seasonProgress(title, index + 1),
          ),
        })),
      setNote: (id: string, note: string) => change(id, () => ({ note: note.trim() || null })),
    };
  }, []);

  const removeTitle = useCallback(
    (id: string) => {
      const index = titles.findIndex((title) => title.id === id);
      if (index < 0) return;
      setRemoved({ title: titles[index], index });
      setTitles((current) => current.filter((title) => title.id !== id));
    },
    [titles],
  );
  const undoRemove = useCallback(() => {
    if (!removed) return;
    setTitles((current) => current.toSpliced(removed.index, 0, removed.title));
    setRemoved(null);
  }, [removed]);
  const forgetRemoved = useCallback(() => setRemoved(null), []);

  const value = useMemo(
    () => ({
      titles,
      partner,
      changePartner,
      round,
      saveRound,
      cameFromApp,
      removed: removed?.title ?? null,
      removeTitle,
      undoRemove,
      forgetRemoved,
      ...actions,
    }),
    [titles, partner, round, cameFromApp, removed, removeTitle, undoRemove, forgetRemoved, actions],
  );
  return (
    <ListContext value={value}>
      <Suspense>
        <PageCounter onPage={countPage} />
      </Suspense>
      {children}
    </ListContext>
  );
}

/** On its own, because reading the address would otherwise hold up every page. */
function PageCounter({ onPage }: { onPage: () => void }) {
  const pathname = usePathname();
  useEffect(onPage, [pathname, onPage]);
  return null;
}

export function useList(): List {
  const list = use(ListContext);
  if (!list) throw new Error("useList needs a ListProvider above it");
  return list;
}
