/*
 * Keeps this phone in step with the server's clock. A phone's own clock can be minutes wrong, so
 * nothing on Watch together is ever worked out from it alone.
 */

/** Two of the phone's clocks at one moment. */
export type Reading = {
  /** Date.now(). It can be wrong, and can be changed, but goes on while the phone sleeps. */
  wall: number;
  /** performance.now(). Nobody can change it, but it may stop while the phone sleeps. */
  steady: number;
};

/** One question to the server, and what it answered. */
export type Reply = { sent: Reading; received: Reading; server: number };

/** What to add to the phone's clock to get the server's. */
export type Clock = {
  offsetMs: number;
  /** It cannot be further off than this. */
  errorMs: number;
  at: Reading;
};

/** More than timers and rounding can explain. */
const jumpMs = 100;
/** How much faster or slower than another a phone's clock may run. Most are far better. */
const driftPerMs = 50 / 1_000_000;

const apart = (a: Reading, b: Reading) => Math.abs(b.wall - a.wall - (b.steady - a.steady));

/** True after the clock was changed or the phone slept, when it has to be measured again. */
export function jumped(clock: Clock, now: Reading): boolean {
  // Two clocks in one phone drift apart a little over an evening too.
  const age = Math.abs(now.steady - clock.at.steady);
  return apart(clock.at, now) > jumpMs + age * driftPerMs;
}

/**
 * The server answered somewhere between asking and hearing back, so its time belongs to the
 * middle. That can be wrong by half the round trip at most, so the shortest one is used.
 */
export function measureClock(replies: Reply[]): Clock | null {
  let best: Clock | null = null;
  for (const { sent, received, server } of replies) {
    // The clock was changed in between, so its numbers do not belong together.
    if (apart(sent, received) > jumpMs) continue;
    const errorMs = (received.steady - sent.steady) / 2;
    if (best && best.errorMs <= errorMs) continue;
    best = { offsetMs: server - (received.wall - errorMs), errorMs, at: received };
  }
  return best;
}

/** Which of two measurements to go on with. A worse one, on a bad network, does not win. */
export function settleClock(old: Clock | null, next: Clock): Clock {
  if (old === null || jumped(old, next.at)) return next;
  const oldError = old.errorMs + (next.at.steady - old.at.steady) * driftPerMs;
  if (next.errorMs <= oldError) return next;
  // Each is right within its own error. If both cannot be, something changed, and the new one is newer.
  return Math.abs(next.offsetMs - old.offsetMs) > oldError + next.errorMs ? next : old;
}

/** What the server's clock says now. */
export function serverNow(clock: Clock, now: Reading): number {
  return now.wall + clock.offsetMs;
}
