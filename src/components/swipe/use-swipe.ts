import { useCallback, useEffect, useRef, useState } from "react";
import {
  answer, isFresh, match, meetRound, newRound, takeAnswerBack, type SwipeRound,
} from "@/lib/domain/swipe";
import type { SwipeReply, SwipeRequest } from "@/lib/domain/swipe-request";

const limitMs = 15_000;
const pauseMs = 600;
const seenKey = "interval-matches-seen";

type Tell = (text: string, more?: { retry?: () => void }) => void;

/** Sends one thing. A dropped connection or a server in trouble gets one more try. */
async function send(body: SwipeRequest): Promise<SwipeReply | null> {
  const signal = AbortSignal.timeout(limitMs);
  for (let last = false; ; last = true) {
    try {
      const response = await fetch("/api/swipe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
        signal,
        keepalive: true,
      });
      if (response.ok) return await response.json();
      if (last || response.status < 500) return null;
    } catch {
      if (last || signal.aborted) return null;
    }
    await new Promise((resolve) => setTimeout(resolve, pauseMs));
  }
}

/** Matches this phone has already shown, so opening swipe night again does not repeat them. */
function readSeen(): string[] {
  try {
    const kept: unknown = JSON.parse(localStorage.getItem(seenKey) ?? "[]");
    return Array.isArray(kept) ? kept.filter((item) => typeof item === "string") : [];
  } catch {
    return [];
  }
}

/** The swipe night the two of you are in. Only your own answers and shared matches ever get here. */
export function useSwipe(
  initial: SwipeRound | null,
  /** The server's time when the app was opened, so the first screen is the same on both. */
  openedAt: number,
  { canChange, tell, onMatch }: {
    canChange: () => boolean;
    tell: Tell;
    /** Called when your answer made a match, so the other phone can be told to look. */
    onMatch: () => void;
  },
) {
  const [round, setRound] = useState(initial);
  const [clock, setClock] = useState(openedAt);
  /** Null until the phone's own memory has been read. */
  const [seen, setSeen] = useState<string[] | null>(null);
  /** Goes up when somebody else's pile takes the place of yours. */
  const [arrivals, setArrivals] = useState(0);
  /** Piles that are no news. */
  const known = useRef(new Set(initial?.id ? [initial.id] : []));
  /** Resolves to the pile's id once the database has it. Null when it was not started. */
  const starting = useRef<Promise<string | null> | null>(null);
  const again = useRef<(titleIds: string[]) => void>(() => {});
  const latest = useRef(initial);
  useEffect(() => {
    latest.current = round;
  }, [round]);

  useEffect(() => {
    queueMicrotask(() => setSeen(readSeen()));
  }, []);

  const refresh = useCallback(async () => {
    setClock(Date.now());
    const before = latest.current?.id;
    let reply: SwipeReply | null = null;
    // A pile of your own on its way is not news, so this waits for it, and looks again after it.
    do {
      await starting.current;
      try {
        const response = await fetch("/api/swipe", { signal: AbortSignal.timeout(limitMs) });
        reply = response.ok ? await response.json() : null;
      } catch {
        // Asked again whenever the connection or the app comes back.
        reply = null;
      }
    } while (starting.current);
    const theirs = reply?.round;
    // The pile went when somebody left the list.
    if (theirs === null && before) setRound((now) => (now?.id === before ? null : now));
    if (!theirs?.id) return;
    setRound((now) => meetRound(now, theirs));
    if (!known.current.has(theirs.id)) {
      known.current.add(theirs.id);
      if (isFresh(theirs, Date.now())) setArrivals((count) => count + 1);
    }
  }, []);

  const start = useCallback(
    (titleIds: string[]) => {
      if (!canChange()) return;
      const mine = newRound(titleIds, Date.now());
      const before = latest.current;
      setClock(mine.startedAt);
      setRound(mine);
      const sent = send({ type: "start", titles: titleIds }).then((reply) => {
        const theirs = reply?.round;
        if (theirs?.id) {
          known.current.add(theirs.id);
          // Cards may have been answered already.
          setRound((now) => (now?.id === null ? { ...theirs, answers: { ...theirs.answers, ...now.answers } } : now));
          return theirs.id;
        }
        setRound((now) => (now?.id === null ? before : now));
        tell("The pile did not start.", { retry: () => again.current(titleIds) });
        return null;
      });
      starting.current = sent;
      void sent.finally(() => {
        if (starting.current === sent) starting.current = null;
      });
    },
    [canChange, tell],
  );
  useEffect(() => {
    again.current = start;
  }, [start]);

  /** The card goes at once. Whether it was a match is known a moment later. */
  const reply = useCallback(
    async (at: string | null, title: string, yes: boolean, name: string) => {
      if (!canChange()) return;
      setRound((now) => now && answer(now, title, yes));
      const id = at ?? (await starting.current);
      if (id === null) return;
      const saved = await send({ type: "answer", round: id, title, yes });
      if (saved === null) {
        setRound((now) => (now?.id === id ? takeAnswerBack(now, title) : now));
        tell(`Your answer to ${name} was not saved. Its card is back.`);
      } else if (saved.match) {
        setRound((now) => (now?.id === id ? match(now, title) : now));
        onMatch();
      }
    },
    [canChange, tell, onMatch],
  );

  const markSeen = useCallback((id: string, title: string) => {
    setSeen((now) => {
      const key = `${id} ${title}`;
      if (now?.includes(key)) return now;
      const next = [...(now ?? []), key].slice(-60);
      try {
        localStorage.setItem(seenKey, JSON.stringify(next));
      } catch {
        // Then it may be shown twice.
      }
      return next;
    });
  }, []);

  const unseen =
    round?.id && seen ? round.matched.find((title) => !seen.includes(`${round.id} ${title}`)) : undefined;

  return {
    round,
    /** Whether swipe night goes on with this pile. An unseen match keeps an old one open. */
    open: isFresh(round, clock) || unseen !== undefined,
    unseen,
    arrivals,
    start,
    reply,
    markSeen,
    refresh,
  };
}

export type Swipe = Omit<ReturnType<typeof useSwipe>, "refresh">;
