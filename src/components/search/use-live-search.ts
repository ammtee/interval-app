"use client";

import { useCallback, useEffect, useState } from "react";
import type { SearchReply, SearchResult } from "@/lib/domain/search";

const pauseMs = 300;

type Answer = SearchReply & { asked: string; problem: "failed" | "offline" | null };

export type LiveSearch = {
  /** Stays on the last results while newer ones are on their way, so the list does not blink. */
  results: SearchResult[];
  missing: SearchReply["missing"];
  state: "idle" | "waiting" | "failed" | "offline";
  retry: () => void;
};

/** Asks TMDB and IGDB, through our server, once typing pauses. */
export function useLiveSearch(query: string, on: boolean): LiveSearch {
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [tries, setTries] = useState(0);
  const words = query.trim();
  const asked = `${tries} ${words}`;

  useEffect(() => {
    if (!on) return;
    const stop = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const reply = await fetch(`/api/search?q=${encodeURIComponent(words)}`, { signal: stop.signal });
        if (!reply.ok) throw new Error(String(reply.status));
        const body: SearchReply = await reply.json();
        if (!stop.signal.aborted) setAnswer({ ...body, asked, problem: null });
      } catch {
        if (stop.signal.aborted) return;
        setAnswer({ results: [], missing: null, asked, problem: navigator.onLine ? "failed" : "offline" });
      }
    }, pauseMs);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [on, words, asked]);

  const retry = useCallback(() => setTries((count) => count + 1), []);
  const waiting = on && answer?.asked !== asked;
  return {
    results: answer?.results ?? [],
    missing: answer?.missing ?? null,
    state: !on ? "idle" : waiting ? "waiting" : (answer?.problem ?? "idle"),
    retry,
  };
}
