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
import { savePartner } from "@/lib/list/actions";
import type { SwipeRound } from "@/lib/domain/swipe";
import type { Title } from "@/lib/domain/title";

type List = {
  titles: Title[];
  partner: Partner;
  /** Shows at once and is saved a moment later. Goes back if saving fails. */
  changePartner: (partner: Partner) => void;
  /** Goes up when a change to the partner was taken back. */
  partnerResets: number;
  /** False until phase 4, while changes to titles last only until a reload. */
  titlesSave: boolean;
  /** Something to tell the person, such as a change that was not saved. */
  note: Note | null;
  forgetNote: () => void;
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

type Note = { key: number; text: string };

const savePauseMs = 500;

const ListContext = createContext<List | null>(null);

/** Holds the list while the app is open. Phase 4 saves changes to titles. */
export function ListProvider({
  initialTitles,
  partner: initialPartner,
  titlesSave = true,
  children,
}: {
  initialTitles: Title[];
  partner: Partner;
  titlesSave?: boolean;
  children: ReactNode;
}) {
  const [titles, setTitles] = useState(initialTitles);
  const [note, setNoteText] = useState<Note | null>(null);
  const tell = useCallback(
    (text: string) => setNoteText((last) => ({ key: (last?.key ?? 0) + 1, text })),
    [],
  );
  const forgetNote = useCallback(() => setNoteText(null), []);
  const { partner, changePartner, partnerResets } = usePartner(initialPartner, tell);
  const [round, saveRound] = useState<SwipeRound | null>(null);
  const [removed, setRemoved] = useState<{ title: Title; index: number } | null>(null);
  const pagesOpened = useRef(0);
  const countPage = useCallback(() => {
    pagesOpened.current += 1;
  }, []);
  const cameFromApp = useCallback(() => pagesOpened.current > 1, []);

  const actions = useMemo(() => {
    const warn = () => {
      if (!titlesSave) tell("Not saved yet. This will be gone when you reload.");
    };
    const change = (id: string, update: (title: Title) => Partial<Title>) => {
      warn();
      setTitles((current) =>
        current.map((title) => (title.id === id ? { ...title, ...update(title) } : title)),
      );
    };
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
          cleanPosterUrl: null,
          backdropUrl: null,
          tint: art?.tint ?? null,
          overview: null,
          note: null,
          ...details,
          id,
          addedAt: now,
          wants: { you: now, partner: null },
        };
        setTitles((current) => [title, ...current]);
        warn();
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
  }, [titlesSave, tell]);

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
      partnerResets,
      titlesSave,
      note,
      forgetNote,
      round,
      saveRound,
      cameFromApp,
      removed: removed?.title ?? null,
      removeTitle,
      undoRemove,
      forgetRemoved,
      ...actions,
    }),
    [
      titles, partner, changePartner, partnerResets, titlesSave, note, forgetNote, round,
      cameFromApp, removed, removeTitle, undoRemove, forgetRemoved, actions,
    ],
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

/** What you call the other person. Typing is saved once it pauses, not at every letter. */
function usePartner(initial: Partner, tell: (text: string) => void) {
  const [partner, setPartner] = useState(initial);
  const [partnerResets, setResets] = useState(0);
  const saved = useRef(initial);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const changePartner = useCallback(
    (next: Partner) => {
      setPartner(next);
      clearTimeout(timer.current);
      const mine = setTimeout(async () => {
        const done = await savePartner(next).catch(() => false);
        if (done) {
          saved.current = next;
        } else if (timer.current === mine) {
          // Unless something newer is on its way, show what is really saved.
          setPartner(saved.current);
          setResets((count) => count + 1);
          tell("That was not saved, so it was put back. Try again.");
        }
      }, savePauseMs);
      timer.current = mine;
    },
    [tell],
  );
  return { partner, changePartner, partnerResets };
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
