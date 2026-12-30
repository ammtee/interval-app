"use client";

import { usePathname, useSearchParams } from "next/navigation";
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
import type { Change } from "@/lib/domain/change";
import { partnerWords, type Partner } from "@/lib/domain/partner";
import type { ProgressStep } from "@/lib/domain/progress";
import { dayOf } from "@/lib/domain/release";
import { savePartner } from "@/lib/list/actions";
import { endSharing as endSharingNow } from "@/lib/list/sharing-actions";
import type { SwipeRound } from "@/lib/domain/swipe";
import { Keep } from "@/components/offline/keep";
import { SwipeNews } from "@/components/swipe/swipe-news";
import { useSwipe, type Swipe } from "@/components/swipe/use-swipe";
import { TogetherNews } from "@/components/together/together-news";
import { useTogether, type TogetherLink } from "@/components/together/use-together";
import type { Title } from "@/lib/domain/title";
import type { ListReply } from "@/lib/list/read-list";
import { useLive } from "./use-live";
import { useRefresh } from "./use-refresh";
import { useSaving, type Failure } from "./use-saving";

type List = {
  titles: Title[];
  partner: Partner;
  /** False until the other person has opened their invite. */
  joined: boolean;
  /** Whether this person made the list, and may share it. */
  owner: boolean;
  /** Removes the other person, or leaves if the list is theirs. False when nothing was changed. */
  endSharing: () => Promise<boolean>;
  /** Such as "2026-12-30". Decides what is out. */
  today: string;
  /** Shows at once and is saved a moment later. Goes back if saving fails. */
  changePartner: (partner: Partner) => void;
  /** Goes up when a change to the partner was taken back. */
  partnerResets: number;
  /** Something to tell the person, such as a change that was not saved. */
  note: Note | null;
  forgetNote: () => void;
  /** True while this is only the copy on this device, and the server has not answered yet. */
  fromDevice: boolean;
  /** False while offline, after saying so. */
  canChange: () => boolean;

  /* Each of these shows at once, and is taken back with a message if it could not be saved. They
     do nothing while offline, and say so: false, or null, means nothing was changed. */

  /** Adds or takes back the want of the person holding the phone. */
  toggleWant: (id: string) => boolean;
  /** Adds a title, wanted by the person adding it. Returns its address. */
  addTitle: (details: Details, found?: FoundArt) => string | null;
  changeDetails: (id: string, details: Partial<Details>) => boolean;
  setFinished: (id: string, finished: boolean) => boolean;
  /** Takes a title off the list. It can be put back until the note about it goes. */
  removeTitle: (id: string) => boolean;
  undoRemove: () => void;
  setProgress: (id: string, step: ProgressStep) => boolean;
  setNote: (id: string, note: string) => boolean;

  /** The title that was just removed, if it can still be put back. */
  removed: Title | null;
  forgetRemoved: () => void;
  /** Notes that were written but not saved, so no writing is lost. */
  unsavedNotes: Record<string, string>;
  forgetUnsavedNote: (id: string) => void;
  swipe: Swipe;
  /** Where the other person is in Watch together, and how to tell them where you are. */
  together: TogetherLink;
  /** True on sample titles, which have no database behind them. */
  sample: boolean;
  tell: Tell;
  /** True once a page has been opened from inside the app, so Back has somewhere to go. */
  cameFromApp: () => boolean;
};

/** What a search result already knows. The rest arrives once it is saved. */
type FoundArt = Pick<Title, "posterUrl" | "tint" | "sourceKey">;

type Note = { key: number; text: string; retry?: () => void; signIn?: true; link?: { href: string; text: string } };

type Tell = (text: string, more?: Omit<Note, "key" | "text">) => void;

const savePauseMs = 500;

const ListContext = createContext<List | null>(null);

/** An id the database accepts too. randomUUID is missing when a phone opens the dev server over Wi-Fi. */
function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

function problemText(change: Change, failure: Failure | "unwanted", name: string): string {
  if (failure === "unwanted") return `${name} was added, but your bar was not filled.`;
  if (failure === "signed out") return "You’re signed out, so that was not saved.";
  if (failure === "gone") return `${name} is no longer on your list.`;
  if (failure === "duplicate") return `${name} is already on your list.`;
  switch (change.type) {
    case "add": return `${name} was not added.`;
    case "remove": return `${name} was not removed.`;
    case "restore": return `${name} was not put back.`;
    case "note": return `Your note on ${name} was not saved.`;
    default: return `${name} was not changed.`;
  }
}

/** Holds the list while the app is open, and saves what is changed. */
export function ListProvider({
  id: listId = null,
  initialTitles,
  partner: initialPartner,
  joined: initialJoined,
  owner,
  today: initialToday,
  round: initialRound = null,
  openedAt = 0,
  fromDevice: initialFromDevice = false,
  keep = false,
  children,
}: {
  /** Null on sample titles, which nobody else can change. */
  id?: string | null;
  initialTitles: Title[];
  partner: Partner;
  joined: boolean;
  owner: boolean;
  today: string;
  /** The newest swipe night, if there is a recent one. */
  round?: SwipeRound | null;
  /** The server's time when this was loaded. */
  openedAt?: number;
  /** Opened from the copy on this device, because the server could not be reached. */
  fromDevice?: boolean;
  /** Whether to keep a copy on this device. */
  keep?: boolean;
  children: ReactNode;
}) {
  const { note, tell, forgetNote } = useNotes();
  const today = useToday(initialToday);
  const [joined, setJoined] = useState(initialJoined);
  const { partner, changePartner, partnerResets } = usePartner(initialPartner, tell);
  const [removed, setRemoved] = useState<Title | null>(null);
  const [unsavedNotes, setUnsavedNotes] = useState<Record<string, string>>({});
  const pagesOpened = useRef(0);
  const countPage = useCallback(() => {
    pagesOpened.current += 1;
  }, []);
  const [fromDevice, setFromDevice] = useState(initialFromDevice);
  const cameFromApp = useCallback(
    // Without a connection every screen is loaded afresh, so the browser is asked instead.
    () => pagesOpened.current > 1 || (initialFromDevice && document.referrer.startsWith(window.location.origin)),
    [initialFromDevice],
  );

  /** Names of titles that were changed, for messages about ones that have gone since. */
  const names = useRef(new Map<string, string>());
  const again = useRef<(change: Change) => void>(() => {});
  const forgetUnsavedNote = useCallback(
    (id: string) => setUnsavedNotes((now) => Object.fromEntries(Object.entries(now).filter(([key]) => key !== id))),
    [],
  );

  const onProblem = useCallback(
    (change: Change, failure: Failure | "unwanted") => {
      if (change.type === "remove") setRemoved((now) => (now?.id === change.id ? null : now));
      if (change.type === "note" && change.note && failure !== "gone") {
        const text = change.note;
        setUnsavedNotes((now) => ({ ...now, [change.id]: text }));
      }
      tell(problemText(change, failure, names.current.get(change.id) ?? "That title"), {
        ...(failure === "failed" ? { retry: () => again.current(change) } : {}),
        ...(failure === "signed out" ? { signIn: true } : {}),
      });
    },
    [tell],
  );
  const refreshOne = useRef<(ids: string[] | "all") => void>(() => {});
  const onAnswer = useCallback((id: string) => refreshOne.current([id]), []);
  const { titles, save, hear, answers } = useSaving(initialTitles, onProblem, onAnswer);
  const onReply = useCallback(
    (ids: string[] | null, reply: ListReply) => {
      // Opening the app again shows what there is for somebody without a list.
      if (!reply.member) return window.location.replace("/");
      hear(ids, reply.titles);
      setJoined(reply.joined);
      setFromDevice(false);
    },
    [hear],
  );
  const refresh = useRefresh(answers, onReply, listId !== null);
  useEffect(() => {
    refreshOne.current = refresh;
  }, [refresh]);
  const wasJoined = useRef(joined);
  useEffect(() => {
    const { subject, is } = partnerWords(partner);
    if (joined && !wasJoined.current) tell(`${subject} joined your list.`);
    if (!joined && wasJoined.current) tell(`${is} no longer on your list.`);
    wasJoined.current = joined;
  }, [joined, partner, tell]);

  const endSharing = useCallback(async () => {
    if (!(await endSharingNow().catch(() => false))) return false;
    if (!owner) window.location.replace("/");
    else if (listId === null) setJoined(false);
    else refresh("all");
    return true;
  }, [owner, listId, refresh]);

  const canChange = useCallback(() => {
    if (navigator.onLine) return true;
    tell("You’re offline, so nothing was changed. Try again when you’re back.");
    return false;
  }, [tell]);

  const tellOther = useRef<() => void>(() => {});
  const onMatch = useCallback(() => tellOther.current(), []);
  const { round, open, unseen, arrivals, start, reply, markSeen, refresh: refreshSwipe } = useSwipe(
    initialRound, openedAt, { canChange, tell, onMatch },
  );
  const swipe = useMemo(
    () => ({ round, open, unseen, arrivals, start, reply, markSeen }),
    [round, open, unseen, arrivals, start, reply, markSeen],
  );

  const actions = useMemo(() => {
    const find = (id: string) => titles.find((title) => title.id === id);
    const change = (next: Change): boolean => {
      if (!canChange()) return false;
      const name = next.type === "add" ? next.title.title : find(next.id)?.title;
      if (name) names.current.set(next.id, name);
      save(next);
      return true;
    };
    return {
      change,
      addTitle: (details: Details, found?: FoundArt) => {
        const now = Date.now();
        const id = newId();
        const title: Title = {
          releaseDate: null,
          releaseLabel: null,
          status: "want",
          finishedAt: null,
          imdbRating: null,
          runtimeMin: null,
          seasonEpisodes: [],
          progress: [],
          platforms: [],
          posterUrl: found?.posterUrl ?? null,
          cleanPosterUrl: null,
          backdropUrl: null,
          tint: found?.tint ?? null,
          overview: null,
          note: null,
          ...details,
          id,
          sourceKey: found?.sourceKey ?? null,
          addedAt: now,
          wants: { you: now, partner: null },
        };
        return change({ type: "add", id, title }) ? id : null;
      },
      changeDetails: (id: string, details: Partial<Details>) =>
        Object.keys(details).length === 0 || change({ type: "edit", id, details }),
      toggleWant: (id: string) =>
        change({ type: "want", id, wanted: find(id)?.wants.you === null, at: Date.now() }),
      setFinished: (id: string, finished: boolean) =>
        change({ type: "finish", id, finished, at: Date.now() }),
      setProgress: (id: string, step: ProgressStep) => change({ type: "progress", id, ...step }),
      setNote: (id: string, text: string) => {
        const done = change({ type: "note", id, note: text.trim() || null });
        if (done) forgetUnsavedNote(id);
        return done;
      },
      removeTitle: (id: string) => {
        const title = find(id);
        if (!title || !change({ type: "remove", id })) return false;
        setRemoved(title);
        return true;
      },
    };
  }, [titles, save, canChange, forgetUnsavedNote]);

  useEffect(() => {
    again.current = (change) => {
      if (actions.change(change) && change.type === "note") forgetUnsavedNote(change.id);
    };
  }, [actions, forgetUnsavedNote]);

  const { heard: togetherHeard, ...nearby } = useTogether();
  const heard = useMemo(
    () => ({ onTitles: refresh, onSwipe: refreshSwipe, ...togetherHeard }),
    [refresh, refreshSwipe, togetherHeard],
  );
  const live = useLive(listId, heard);
  useEffect(() => {
    tellOther.current = live.tellMatch;
  }, [live]);
  const { others, changes, leftVisit } = nearby;
  const together = useMemo(
    () => ({ others, changes, leftVisit, say: live.say, tellTogether: live.tellTogether }),
    [others, changes, leftVisit, live],
  );
  const sample = listId === null;

  const undoRemove = useCallback(() => {
    if (removed && actions.change({ type: "restore", id: removed.id })) setRemoved(null);
  }, [removed, actions]);
  const forgetRemoved = useCallback(() => setRemoved(null), []);

  const value = useMemo(
    () => ({
      titles, partner, joined, owner, endSharing, today, changePartner, partnerResets, note, forgetNote, canChange,
      swipe, together, sample, tell, cameFromApp, removed, undoRemove, forgetRemoved, unsavedNotes,
      forgetUnsavedNote, fromDevice, ...actions,
    }),
    [
      titles, partner, joined, owner, endSharing, today, changePartner, partnerResets, note, forgetNote, canChange,
      swipe, together, sample, tell, cameFromApp, removed, undoRemove, forgetRemoved, unsavedNotes, forgetUnsavedNote, fromDevice,
      actions,
    ],
  );
  return (
    <ListContext value={value}>
      <Suspense>
        <PageCounter onPage={countPage} />
        <SwipeNews />
        <TogetherNews />
        <JustJoined tell={tell} />
      </Suspense>
      {keep && <Keep id={listId} titles={titles} partner={partner} joined={joined} owner={owner} />}
      {children}
    </ListContext>
  );
}

/** Messages wait their turn, so one failure never hides another. */
function useNotes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const lastKey = useRef(0);
  const tell = useCallback((text: string, more: Omit<Note, "key" | "text"> = {}) => {
    const key = (lastKey.current += 1);
    setNotes((now) => (now.some((note) => note.text === text) ? now : [...now, { key, text, ...more }]));
  }, []);
  const forgetNote = useCallback(() => setNotes((now) => now.slice(1)), []);
  return { note: notes[0] ?? null, tell, forgetNote };
}

/** The app can stay open past midnight, so the day is read again when it comes to the front. */
function useToday(initial: string): string {
  const [today, setToday] = useState(initial);
  useEffect(() => {
    const read = () => {
      if (document.visibilityState === "visible") setToday(dayOf(Date.now()));
    };
    document.addEventListener("visibilitychange", read);
    return () => document.removeEventListener("visibilitychange", read);
  }, []);
  return today;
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

/** Somebody new has not said yet what they call the other person. */
function JustJoined({ tell }: { tell: Tell }) {
  // From Next, because the browser's own address can still be the invite's at this moment.
  const joined = useSearchParams().has("joined");
  useEffect(() => {
    if (!joined) return;
    window.history.replaceState(null, "", "/");
    tell("You share this list now. What do you call the other person?", { link: { href: "/settings", text: "Choose" } });
  }, [joined, tell]);
  return null;
}

export function useList(): List {
  const list = use(ListContext);
  if (!list) throw new Error("useList needs a ListProvider above it");
  return list;
}
