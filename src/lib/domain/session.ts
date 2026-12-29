import type { TitleKind } from "./title";

/** The room the server leaves for 3, 2, 1. See `control_session` in the migration. */
export const leadMs = 4000;

/**
 * One evening of watching together. It follows `watch_sessions`: the clock is worked out from the
 * moment it started, so two phones that know that moment show the same time.
 */
export type Session = {
  state: "lobby" | "playing" | "paused";
  you: boolean;
  partner: boolean;
  /** Where the film was at the last change. */
  positionMs: number;
  /** While playing: when `positionMs` began counting. It lies ahead during the countdown. */
  startsAt: number | null;
};

export const lobby: Session = {
  state: "lobby",
  you: false,
  partner: false,
  positionMs: 0,
  startsAt: null,
};

export function play(session: Session, now: number): Session {
  if (session.state === "playing") return session;
  return { ...session, state: "playing", startsAt: now + leadMs };
}

/** The countdown starts by itself once both are ready. */
export function setReady(
  session: Session,
  who: "you" | "partner",
  ready: boolean,
  now: number,
): Session {
  if (session.state !== "lobby") return session;
  const next = { ...session, [who]: ready };
  return next.you && next.partner ? play(next, now) : next;
}

export function filmTime({ positionMs, startsAt }: Session, now: number): number {
  return positionMs + (startsAt === null ? 0 : Math.max(0, now - startsAt));
}

export function pause(session: Session, now: number): Session {
  if (session.state !== "playing") return session;
  return { ...session, state: "paused", positionMs: filmTime(session, now), startsAt: null };
}

/** Stops the countdown. Before the film has started, that means getting ready again. */
export function cancel(session: Session, now: number): Session {
  const stopped = pause(session, now);
  return stopped.positionMs === 0 ? lobby : stopped;
}

/** 3, 2 or 1 during the countdown, and null at any other time. */
export function countdown({ startsAt }: Session, now: number): number | null {
  if (startsAt === null || now >= startsAt) return null;
  return Math.min(3, Math.ceil((startsAt - now) / 1000));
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
