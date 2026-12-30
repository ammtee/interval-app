import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { jumped, measureClock, serverNow, settleClock, type Clock, type Reading, type Reply } from "@/lib/domain/clock";
import { untilNextSecond, type Session } from "@/lib/domain/session";

const questions = 5;
const limitMs = 4000;
const againMs = 5 * 60_000;
const afterFailureMs = 3000;

const read = (): Reading => ({ wall: Date.now(), steady: performance.now() });

/** Asks the database itself, because a longer way round makes a less exact clock. */
async function askServer(sample: boolean): Promise<number> {
  const signal = AbortSignal.timeout(limitMs);
  if (sample) return (await (await fetch("/api/together", { signal })).json()).serverTime;
  const { browserClient } = await import("@/lib/supabase/browser");
  const { data, error } = await browserClient().rpc("server_time").abortSignal(signal);
  const time = Date.parse(String(data));
  if (error || Number.isNaN(time)) throw new Error("The server did not say the time");
  return time;
}

/** The server's clock, measured when this opens and again whenever this phone's own was disturbed. */
export function useServerClock(sample: boolean) {
  const [clock, setClock] = useState<Clock | null>(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef<Clock | null>(null);
  const next = useRef(0);
  const measuring = useRef(false);

  const measure = useCallback(async () => {
    if (measuring.current) return;
    measuring.current = true;
    const replies: Reply[] = [];
    try {
      for (let i = 0; i < questions; i += 1) {
        const sent = read();
        const server = await askServer(sample);
        replies.push({ sent, received: read(), server });
      }
    } catch {
      // Fewer answers will do.
    }
    const measured = measureClock(replies);
    if (measured) {
      latest.current = settleClock(latest.current, measured);
      setClock(latest.current);
    }
    setFailed(measured === null);
    next.current = performance.now() + (measured ? againMs : afterFailureMs);
    measuring.current = false;
  }, [sample]);

  useEffect(() => {
    const check = () => {
      if (document.visibilityState !== "visible") return;
      const disturbed = latest.current !== null && jumped(latest.current, read());
      // After a failure, a disturbed clock waits its turn too.
      if (performance.now() >= next.current || (disturbed && next.current - performance.now() > afterFailureMs)) {
        void measure();
      }
    };
    const back = () => {
      if (document.visibilityState !== "visible") return;
      next.current = 0;
      check();
    };
    back();
    const timer = setInterval(check, 1000);
    document.addEventListener("visibilitychange", back);
    window.addEventListener("online", back);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("online", back);
    };
  }, [measure]);

  return { clock, failed };
}

/** The server's time, refreshed at the very moment the number on the screen has to change. */
export function useServerNow(clock: Clock | null, session: Session | null): number | null {
  const [now, setNow] = useState<number | null>(null);
  // Before the screen is painted, so an old number never shows for a moment.
  useLayoutEffect(() => {
    if (!clock || !session) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      clearTimeout(timer);
      const time = serverNow(clock, read());
      setNow(time);
      const wait = untilNextSecond(session, time);
      if (wait !== null) timer = setTimeout(tick, wait);
    };
    tick();
    // A phone stops timers in the background, so catch up on the way back.
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [clock, session]);
  return clock && session ? now : null;
}
