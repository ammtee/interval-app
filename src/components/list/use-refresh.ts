import { useCallback, useEffect, useRef, type RefObject } from "react";
import type { ListReply } from "@/lib/list/read-list";

/** Long enough for one tap's messages to arrive together. */
const gatherMs = 120;
const againMs = 3000;
const limitMs = 15_000;
/** More than this and the whole list is quicker. */
const mostIds = 30;

type Asked = Set<string> | "all";

/**
 * Fetches titles again after hearing that they changed. Messages that come together become one
 * fetch, and there is never more than one on its way.
 */
export function useRefresh(
  /** Goes up each time a change of your own has been answered. */
  answers: RefObject<number>,
  /** Null for the ids means all of them. */
  onReply: (ids: string[] | null, reply: ListReply) => void,
  on: boolean,
) {
  const asked = useRef<Asked>(new Set());
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const run = useRef<() => void>(() => {});

  const add = useCallback((ids: string[] | "all") => {
    if (ids === "all" || asked.current === "all") {
      asked.current = "all";
      return;
    }
    for (const id of ids) asked.current.add(id);
    if (asked.current.size > mostIds) asked.current = "all";
  }, []);

  const refresh = useCallback(
    (ids: string[] | "all") => {
      if (!on) return;
      add(ids);
      if (busy.current) return;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => run.current(), gatherMs);
    },
    [on, add],
  );

  useEffect(() => {
    let failures = 0;
    run.current = async () => {
      const now: Asked = asked.current;
      const ids = now === "all" ? null : [...now];
      if (ids?.length === 0) return;
      asked.current = new Set();
      busy.current = true;
      const before = answers.current;
      let reply: ListReply | null = null;
      try {
        const response = await fetch(ids ? `/api/list?ids=${ids.join()}` : "/api/list", {
          signal: AbortSignal.timeout(limitMs),
        });
        if (response.ok) reply = await response.json();
      } catch {
        // Tried again below, and whenever the connection or the app comes back.
      }
      busy.current = false;
      if (reply === null) {
        failures += 1;
        if (failures > 2) {
          failures = 0;
          return;
        }
        add(ids ?? "all");
        timer.current = setTimeout(() => run.current(), againMs);
        return;
      }
      failures = 0;
      // One of your own changes was saved meanwhile, so this may be from before it.
      if (answers.current !== before) return refresh(ids ?? "all");
      onReply(ids, reply);
      // More was heard while this was on its way.
      refresh([]);
    };
    return () => clearTimeout(timer.current);
  }, [answers, onReply, refresh, add]);

  return refresh;
}
