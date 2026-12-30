import { useCallback, useMemo, useRef, useState } from "react";
import {
  lose, make, meet, receive, receiveAll, settle, shown, startList, takeBack, type Change,
} from "@/lib/domain/change";
import type { SaveReply } from "@/lib/domain/save-request";
import type { Title } from "@/lib/domain/title";
import { toRequest } from "@/lib/domain/to-request";

const limitMs = 15_000;
const pauseMs = 600;

export type Failure = "failed" | "signed out" | "gone" | "duplicate";
type Answer = { failure: Failure | null; reply: SaveReply };

/** Sends one change. A dropped connection or a server in trouble gets one more try. */
async function send(change: Change): Promise<Answer> {
  const signal = AbortSignal.timeout(limitMs);
  for (let last = false; ; last = true) {
    try {
      const response = await fetch("/api/list", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(toRequest(change)),
        signal,
        // Lets it finish if the app is closed.
        keepalive: true,
      });
      const reply: SaveReply = await response.json().catch(() => ({}));
      if (response.ok) return { failure: null, reply };
      if (response.status === 401) return { failure: "signed out", reply };
      if (response.status === 409) return { failure: "duplicate", reply };
      if (response.status === 410) return { failure: "gone", reply };
      if (last || response.status < 500) return { failure: "failed", reply };
    } catch {
      if (last || signal.aborted) return { failure: "failed", reply: {} };
    }
    await new Promise((resolve) => setTimeout(resolve, pauseMs));
  }
}

/**
 * The titles as the screen shows them, and a way to change them. A change shows at once and is
 * saved behind the screen: in order for one title, side by side for different ones.
 */
export function useSaving(
  initial: Title[],
  /** Called once a change has been taken back, or was only partly saved. */
  onProblem: (change: Change, failure: Failure | "unwanted") => void,
  /** Called with the title's id after each answer, whatever it was. */
  onAnswer: (id: string) => void,
) {
  const [state, setState] = useState(() => startList(initial));
  const titles = useMemo(() => shown(state), [state]);
  const lastKey = useRef(0);
  /** How many changes have been answered. What was read before the last one may be out of date. */
  const answers = useRef(0);
  /** For each title, whether it can still be changed once everything before has been answered. */
  const lines = useRef(new Map<string, Promise<boolean>>());

  const save = useCallback(
    (change: Change) => {
      const key = (lastKey.current += 1);
      setState((now) => make(now, key, change));

      const run = async (before: boolean): Promise<boolean> => {
        // The title was not added, or is gone. This change went with it, and that was said.
        if (!before && change.type !== "add") return false;
        const { failure, reply } = await send(change);
        answers.current += 1;
        onAnswer(change.id);
        if (failure === null) {
          setState((now) => settle(now, key, reply.title));
          if (reply.unwanted) onProblem(change, "unwanted");
          return true;
        }
        if (failure === "duplicate" && reply.title) {
          const theirs = reply.title;
          setState((now) => meet(now, key, theirs));
        } else if (failure === "gone") setState((now) => lose(now, change.id));
        else setState((now) => takeBack(now, key));
        onProblem(change, failure);
        return change.type !== "add" && failure !== "gone";
      };
      const line = (lines.current.get(change.id) ?? Promise.resolve(true)).then(run);
      lines.current.set(change.id, line);
    },
    [onProblem, onAnswer],
  );

  /** Shows what the database now says. Null for the ids means the whole list. */
  const hear = useCallback((ids: string[] | null, found: Title[]) => {
    setState((now) => (ids ? receive(now, ids, found) : receiveAll(now, found)));
  }, []);

  return { titles, save, hear, answers };
}
