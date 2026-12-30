import type { TitleKind } from "./title";

/** The room the server leaves for 3, 2, 1. See `control_session` in the migration. */
export const leadMs = 4000;

const minuteMs = 60_000;
/** A clock still running this long after the film ended was forgotten. */
const afterEndMs = 30 * minuteMs;
const unknownLengthMs = 6 * 60 * minuteMs;
const waitingMs = 24 * 60 * minuteMs;

/**
 * One evening of watching together, as the database has it in `watch_sessions`. Every time here is
 * the server's. The clock is worked out from the moment it started, so two phones that know that
 * moment show the same time.
 */
export type Session = {
  id: string;
  titleId: string;
  state: "lobby" | "playing" | "paused";
  /** Where the film was at the last change. */
  positionMs: number;
  /** While playing: when `positionMs` began counting. It lies ahead during the countdown. */
  startsAt: number | null;
  createdAt: number;
};

export type Step = "lobby" | "countdown" | "playing" | "paused";

/** Stopping the first countdown means getting ready again, so that is the lobby too. */
export function shownState(session: Session): Session["state"] {
  return session.state === "paused" && session.positionMs === 0 ? "lobby" : session.state;
}

export function startSession(id: string, titleId: string, now: number): Session {
  return { id, titleId, state: "lobby", positionMs: 0, startsAt: null, createdAt: now };
}

/* The same rules as control_session. Only sample titles and tests use these two. */

export function play(session: Session, now: number): Session {
  if (session.state === "playing") return session;
  return { ...session, state: "playing", startsAt: now + leadMs };
}

export function pause(session: Session, now: number): Session {
  if (session.state !== "playing") return session;
  return { ...session, state: "paused", positionMs: filmTime(session, now), startsAt: null };
}

export function filmTime({ positionMs, startsAt }: Session, now: number): number {
  return positionMs + (startsAt === null ? 0 : Math.max(0, now - startsAt));
}

/** 3, 2 or 1 during the countdown, and null at any other time. */
export function countdown({ startsAt }: Session, now: number): number | null {
  if (startsAt === null || now >= startsAt) return null;
  return Math.min(3, Math.ceil((startsAt - now) / 1000));
}

/** What the screen shows. */
export function stepOf(session: Session, now: number): Step {
  return countdown(session, now) === null ? shownState(session) : "countdown";
}

/** Milliseconds until the number on the screen changes. Null while it stands still. */
export function untilNextSecond(session: Session, now: number): number | null {
  if (session.startsAt === null) return null;
  const ahead = session.startsAt - now;
  return ahead > 0 ? ahead % 1000 || 1000 : 1000 - (filmTime(session, now) % 1000);
}

/** Whether both of you forgot to close it. The length is of one film or episode. */
export function isOver(session: Session, runtimeMin: number | null, now: number): boolean {
  if (session.state !== "playing") return now - session.createdAt > waitingMs;
  const limit = runtimeMin === null ? unknownLengthMs : runtimeMin * minuteMs + afterEndMs;
  return filmTime(session, now) > limit;
}

/** "0:25:10" */
export function clockText(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const two = (value: number) => String(value).padStart(2, "0");
  return `${Math.floor(seconds / 3600)}:${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`;
}

export function watchedThing(kind: TitleKind): "film" | "episode" {
  return kind === "series" ? "episode" : "film";
}
