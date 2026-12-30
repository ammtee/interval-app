import { isOver, pause, play, shownState, startSession, type Session } from "@/lib/domain/session";
import type { TogetherRequest } from "@/lib/domain/together-request";
import { sampleTitles } from "./titles";

/*
 * Watch together on sample titles, for two windows on this computer. It is kept in this server's
 * memory and follows the same rules as the database.
 */
const store = globalThis as typeof globalThis & { sampleSessions?: Map<string, Session> };
const sessions = (store.sampleSessions ??= new Map());

/** `room` keeps tests that run side by side apart. */
export function sampleSession(room: string, asked?: TogetherRequest): Session | null {
  const now = Date.now();
  const kept = sessions.get(room) ?? null;
  const length = sampleTitles.find((title) => title.id === kept?.titleId)?.runtimeMin ?? null;
  const open = kept && !isOver(kept, length, now) ? kept : null;
  const keep = (next: Session) => {
    sessions.set(room, next);
    return next;
  };
  if (!asked) return open;
  if (asked.type === "join") {
    if (open && !asked.fresh && (open.titleId === asked.title || shownState(open) !== "lobby")) return open;
    return keep(startSession(crypto.randomUUID(), asked.title, now));
  }
  if (open?.id !== asked.session) return open;
  if (asked.type === "end") {
    sessions.delete(room);
    return null;
  }
  if (shownState(open) !== asked.from) return open;
  return keep(asked.type === "play" ? play(open, now) : pause(open, now));
}
