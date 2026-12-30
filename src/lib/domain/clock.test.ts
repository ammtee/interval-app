import { describe, expect, it } from "vitest";
import { jumped, measureClock, serverNow, settleClock, type Reading, type Reply } from "./clock";
import { countdown, filmTime, leadMs, startSession, play } from "./session";

const minutes = (value: number) => value * 60_000;

/**
 * A phone, a server and the true time between them, so a test can say how far off the phone is.
 * `wrongBy` is what the phone's clock is ahead of the truth.
 */
function phone(wrongBy: number) {
  let true_ = 1_800_000_000_000;
  let asleep = 0;
  let wrong = wrongBy;
  const serverAhead = 340; // the server's clock is not the truth either
  const read = (): Reading => ({ wall: true_ + wrong, steady: true_ - 1_800_000_000_000 - asleep });
  return {
    read,
    server: () => true_ + serverAhead,
    wait: (ms: number) => { true_ += ms; },
    /** The steady clock stops while a phone sleeps. The one on the wall does not. */
    sleep: (ms: number) => { true_ += ms; asleep += ms; },
    changeClock: (ms: number) => { wrong += ms; },
    ask(out: number, back: number): Reply {
      const sent = read();
      true_ += out;
      const server = true_ + serverAhead;
      true_ += back;
      return { sent, received: read(), server };
    },
  };
}

describe("the difference from the server's clock", () => {
  for (const [name, wrongBy] of [["right", 0], ["two minutes fast", minutes(2)], ["two minutes slow", -minutes(2)]] as const) {
    it(`is found when the phone's clock is ${name}`, () => {
      const one = phone(wrongBy);
      const clock = measureClock([one.ask(40, 40), one.ask(30, 30), one.ask(90, 90), one.ask(35, 35), one.ask(50, 50)])!;
      expect(serverNow(clock, one.read())).toBe(one.server());
      one.wait(minutes(100));
      expect(serverNow(clock, one.read())).toBe(one.server());
    });
  }
  it("uses the reply with the shortest round trip", () => {
    const one = phone(0);
    // Four slow, lopsided replies, and one quick one.
    const clock = measureClock([one.ask(20, 900), one.ask(700, 30), one.ask(22, 26), one.ask(15, 400), one.ask(300, 20)])!;
    expect(Math.abs(serverNow(clock, one.read()) - one.server())).toBeLessThanOrEqual(2);
  });
  it("is never wrong by more than half the shortest round trip, however lopsided", () => {
    for (const [out, back] of [[400, 0], [0, 400], [390, 10]]) {
      const one = phone(minutes(2));
      const clock = measureClock([one.ask(out, back)])!;
      expect(clock.errorMs).toBe(200);
      expect(Math.abs(serverNow(clock, one.read()) - one.server())).toBeLessThanOrEqual(clock.errorMs);
    }
  });
  it("leaves out a reply during which the phone's clock was changed", () => {
    const one = phone(0);
    const sent = one.ask(5, 5);
    one.changeClock(minutes(2));
    const across = { ...one.ask(1, 1), sent: sent.sent };
    expect(measureClock([across])).toBeNull();
    const clock = measureClock([across, one.ask(30, 30)])!;
    expect(serverNow(clock, one.read())).toBe(one.server());
  });
  it("is unknown without a reply", () => expect(measureClock([])).toBeNull());
});

describe("measuring again", () => {
  it("is needed after the clock was changed, or the phone slept", () => {
    const one = phone(0);
    const clock = measureClock([one.ask(20, 20)])!;
    one.wait(minutes(90));
    expect(jumped(clock, one.read())).toBe(false);
    one.sleep(minutes(3));
    expect(jumped(clock, one.read())).toBe(true);
    // Until then, the clock on the wall is still right after a sleep.
    expect(serverNow(clock, one.read())).toBe(one.server());

    const other = phone(0);
    const before = measureClock([other.ask(20, 20)])!;
    other.changeClock(-minutes(2));
    expect(jumped(before, other.read())).toBe(true);
    const after = settleClock(before, measureClock([other.ask(200, 200)])!);
    expect(serverNow(after, other.read())).toBe(other.server());
  });
  it("keeps the better measurement when the network is worse the second time", () => {
    const one = phone(0);
    const good = measureClock([one.ask(20, 20)])!;
    one.wait(minutes(5));
    const kept = settleClock(good, measureClock([one.ask(20, 600)])!);
    expect(serverNow(kept, one.read())).toBe(one.server());
    const better = settleClock(good, measureClock([one.ask(5, 5)])!);
    expect(better.errorMs).toBe(5);
  });
  it("trusts the new one when both cannot be true", () => {
    const one = phone(0);
    const old = measureClock([one.ask(20, 20)])!;
    const drifted = measureClock([one.ask(100, 100)])!;
    const settled = settleClock(old, { ...drifted, offsetMs: drifted.offsetMs + 5000 });
    expect(settled.offsetMs).toBe(drifted.offsetMs + 5000);
  });
});

describe("two phones on one session", () => {
  it("show the same with clocks four minutes apart, even if one hears late", () => {
    const [fast, slow] = [phone(minutes(2)), phone(-minutes(2))];
    const clocks = [fast, slow].map((one) => measureClock([one.ask(30, 30)])!);
    const session = play(startSession("s", "la-la-land", fast.server()), fast.server());
    const shown = () => [fast, slow].map((one, i) => {
      const now = serverNow(clocks[i], one.read());
      return [countdown(session, now), filmTime(session, now)];
    });
    // The slow one hears 2.5 seconds after the tap. It starts at 2, like the other.
    for (const one of [fast, slow]) one.wait(2500);
    expect(shown()).toEqual([[2, 0], [2, 0]]);
    for (const one of [fast, slow]) one.wait(leadMs - 2500);
    expect(shown()).toEqual([[null, 0], [null, 0]]);
    for (const one of [fast, slow]) one.wait(minutes(25));
    expect(shown()).toEqual([[null, minutes(25)], [null, minutes(25)]]);
  });
});
