import { useCallback, useEffect, useRef, useState } from "react";
import { useList } from "@/components/list/list-provider";
import { shownState, stepOf, type Session } from "@/lib/domain/session";
import type { TogetherReply, TogetherRequest } from "@/lib/domain/together-request";
import { useServerClock, useServerNow } from "./use-server-clock";

const limitMs = 8000;
const pollMs = 10_000;
/** While the server cannot be reached. */
const lostPollMs = 3000;
/** React can close and open a screen in one go. That is not leaving. */
const leaveMs = 200;

/** One request. A dropped connection gets one more try, which does no harm: see `from`. */
async function send(body?: TogetherRequest): Promise<Session | null> {
  const signal = AbortSignal.timeout(limitMs);
  const once = () =>
    fetch("/api/together", body && {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal,
      // Leaving is still said when the app is being closed.
      keepalive: true,
    });
  const response = await once().catch((error: unknown) => {
    if (!body || signal.aborted) throw error;
    return once();
  });
  if (!response.ok) throw new Error(String(response.status));
  return ((await response.json()) as TogetherReply).session ?? null;
}

type Place =
  | { name: "opening" | "failed" | "ended" }
  /** Another title is under way. */
  | { name: "busy"; session: Session }
  | { name: "in"; session: Session; /** It was already under way when this phone opened it. */ resumed: boolean };

/** This phone's side of Watch together. The database holds the clock, and both only read it. */
export function useRoom(titleId: string) {
  const { together, sample, joined, canChange, tell } = useList();
  const { others, changes, leftVisit, say, tellTogether } = together;
  const [place, setPlace] = useState<Place>({ name: "opening" });
  const [ready, setReady] = useState(false);
  const [acting, setActing] = useState(false);
  const [lost, setLost] = useState(false);
  const [visit, setVisit] = useState<string | null>(null);
  const { clock, failed } = useServerClock(sample);
  const session = place.name === "in" ? place.session : null;
  const now = useServerNow(clock, session);
  const step = session && now !== null ? stepOf(session, now) : null;

  const inRoom = others.filter((other) => other.title === titleId);
  const partnerHere = inRoom.length > 0;
  const partnerReady = inRoom.some((other) => other.ready);

  /** Goes up when something was changed from here, so an answer from before it is thrown away. */
  const age = useRef(0);
  const asking = useRef(false);
  /** Something changed while it was asking, so the answer on its way may be old. */
  const askAgain = useRef(false);
  /** The visit under way, for the moment of leaving. */
  const inside = useRef<string | null>(null);

  const show = useCallback(
    (next: Session | null, opening: boolean) => {
      if (next && shownState(next) !== "lobby") setReady(false);
      setPlace((before) => {
        if (next?.titleId === titleId) {
          const same = before.name === "in" && before.session.id === next.id;
          // The same answer again must not restart the ticking.
          if (same && before.session.state === next.state && before.session.startsAt === next.startsAt && before.session.positionMs === next.positionMs) return before;
          return { name: "in", session: next, resumed: same ? before.resumed : opening && shownState(next) !== "lobby" };
        }
        if (opening) return next ? { name: "busy", session: next } : { name: "failed" };
        // Before it was opened, or after it ended, what the list does elsewhere is no news.
        return before.name === "in" ? { name: "ended" } : before;
      });
    },
    [titleId],
  );

  const open = useCallback(
    async (fresh: boolean) => {
      age.current += 1;
      const mine = age.current;
      const id = String(Math.random());
      inside.current = id;
      setVisit(id);
      setReady(false);
      setPlace({ name: "opening" });
      try {
        const next = await send({ type: "join", title: titleId, fresh });
        if (mine !== age.current) return;
        age.current += 1;
        setLost(false);
        show(next, true);
        tellTogether();
      } catch {
        if (mine === age.current) setPlace({ name: "failed" });
      }
    },
    [titleId, show, tellTogether],
  );

  const ask = useCallback(async () => {
    if (asking.current) {
      askAgain.current = true;
      return;
    }
    asking.current = true;
    try {
      // Asked again when something was changed meanwhile, from here or from the other phone.
      for (let mine = -1; mine !== age.current || askAgain.current;) {
        mine = age.current;
        askAgain.current = false;
        const next = await send();
        if (mine === age.current) show(next, false);
      }
      setLost(false);
    } catch {
      setLost(true);
    }
    asking.current = false;
  }, [show]);

  const act = useCallback(
    async (type: "play" | "pause") => {
      if (!session || acting) return;
      if (!canChange()) return setReady(false);
      setActing(true);
      const from = shownState(session);
      try {
        const next = await send(
          type === "pause" ? { type, session: session.id, from: "playing" }
            : { type, session: session.id, from: from === "paused" ? "paused" : "lobby" },
        );
        age.current += 1;
        setLost(false);
        show(next, false);
        tellTogether();
      } catch {
        setReady(false);
        tell(
          type === "pause" ? "That did not go through. The clock is still running."
            : "The countdown did not start. Try again.",
        );
      }
      setActing(false);
    },
    [session, acting, canChange, show, tell, tellTogether],
  );

  // What leaving needs to know, at the moment of leaving.
  const last = useRef<{ end: string | null }>({ end: null });
  const [seen, setSeen] = useState<string | null>(null);
  const current = inRoom[0]?.visit ?? null;
  if (current !== null && current !== seen) setSeen(current);
  const theyLeft = !partnerHere && seen !== null && seen === leftVisit;
  useEffect(() => {
    // A locked phone looks the same as an empty room. So a film under way ends only when the other
    // person closed it too, and an empty lobby whenever nobody is there.
    const alone = step === "lobby" ? !partnerHere : theyLeft;
    last.current = { end: session && alone ? session.id : null };
  }, [session, step, partnerHere, theyLeft]);

  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    if (!joined) return;
    clearTimeout(leaving.current);
    if (inside.current === null) queueMicrotask(() => void open(false));
    return () => {
      leaving.current = setTimeout(() => {
        const id = inside.current;
        inside.current = null;
        age.current += 1;
        if (id) say(id, null);
        if (last.current.end) void send({ type: "end", session: last.current.end }).then(tellTogether, () => {});
        setVisit(null);
      }, leaveMs);
    };
  }, [joined, open, say, tellTogether]);

  const isIn = place.name === "in";
  const ended = place.name === "ended";
  useEffect(() => {
    if (visit && isIn) say(visit, { visit, title: titleId, ready });
    if (visit && ended) say(visit, null);
  }, [visit, isIn, ended, titleId, ready, say]);

  // A message may be lost without either phone noticing, so this also asks every few seconds.
  useEffect(() => {
    if (!isIn) return;
    queueMicrotask(ask);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void ask();
    }, lost ? lostPollMs : pollMs);
    return () => clearInterval(timer);
  }, [isIn, lost, changes, ask]);

  // Either phone may start it. The second time does nothing.
  const both = step === "lobby" && ready && partnerReady;
  const start = useRef(act);
  useEffect(() => {
    start.current = act;
  }, [act]);
  useEffect(() => {
    if (both) queueMicrotask(() => void start.current("play"));
  }, [both]);

  return {
    place: isIn && step === null ? { name: failed ? ("failed" as const) : ("opening" as const) } : place,
    session,
    step,
    now,
    ready,
    partnerReady,
    partnerHere,
    acting,
    lost,
    toggleReady: () => {
      if (canChange()) setReady((before) => !before);
    },
    play: () => void act("play"),
    pause: () => void act("pause"),
    open: (fresh: boolean) => void open(fresh),
  };
}

export type Room = ReturnType<typeof useRoom>;
