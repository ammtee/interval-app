import { describe, expect, it } from "vitest";
import {
  clockText,
  countdown,
  filmTime,
  isOver,
  leadMs,
  pause,
  play,
  startSession,
  stepOf,
  untilNextSecond,
} from "./session";

const now = 1_000_000;
const minutes = (value: number) => value * 60_000;
const hours = (value: number) => minutes(value * 60);
const lobby = startSession("one", "la-la-land", now);

describe("watching together", () => {
  it("counts 3, 2, 1 and lands on the start", () => {
    const session = play(lobby, now);
    const at = (ms: number) => countdown(session, now + ms);
    expect([0, 999, 1001, 2001, 3001, 3999].map(at)).toEqual([3, 3, 3, 2, 1, 1]);
    expect(at(4000)).toBeNull();
    expect(filmTime(session, now + 4000)).toBe(0);
  });
  it("keeps the same time through an interval", () => {
    const paused = pause(play(lobby, now), now + leadMs + minutes(25));
    expect(filmTime(paused, now + minutes(500))).toBe(minutes(25));
    const again = play(paused, now + minutes(40));
    expect(filmTime(again, now + minutes(40) + leadMs + 1000)).toBe(minutes(25) + 1000);
  });
  it("goes back to the lobby or the interval when the countdown is cancelled", () => {
    const cancelled = pause(play(lobby, now), now + 1000);
    expect(stepOf(cancelled, now + 1000)).toBe("lobby");
    const paused = pause(play(lobby, now), now + leadMs + minutes(5));
    const again = pause(play(paused, now + minutes(9)), now + minutes(9) + 500);
    expect(stepOf(again, now + minutes(9) + 500)).toBe("paused");
    expect(again.positionMs).toBe(minutes(5));
  });
  it("does nothing when the same thing is asked twice", () => {
    const started = play(lobby, now);
    expect(play(started, now + 900)).toBe(started);
    const paused = pause(started, now + minutes(5));
    expect(pause(paused, now + minutes(6))).toBe(paused);
  });
  it("knows the step at every moment", () => {
    const started = play(lobby, now);
    expect(stepOf(lobby, now)).toBe("lobby");
    expect(stepOf(started, now + leadMs - 1)).toBe("countdown");
    expect(stepOf(started, now + leadMs)).toBe("playing");
  });
  it("changes the number on the second, not a little after", () => {
    const started = play(lobby, now);
    expect(untilNextSecond(started, now)).toBe(1000);
    expect(untilNextSecond(started, now + 1750)).toBe(250);
    expect(untilNextSecond(started, now + leadMs)).toBe(1000);
    expect(untilNextSecond(started, now + leadMs + 1400)).toBe(600);
    // An interval can stop part way through a second.
    const paused = pause(started, now + leadMs + 2300);
    const again = play(paused, now + minutes(1));
    expect(untilNextSecond(again, now + minutes(1) + leadMs)).toBe(700);
    expect(untilNextSecond(lobby, now)).toBeNull();
  });
  it("writes the clock as in the picture", () => {
    expect(clockText(minutes(25) + 10_400)).toBe("0:25:10");
    expect(clockText(minutes(125))).toBe("2:05:00");
  });
});

describe("a forgotten session", () => {
  const started = play(lobby, now);
  const since = now + leadMs;
  it("ends 30 minutes after the film does", () => {
    expect(isOver(started, 128, since + minutes(157))).toBe(false);
    expect(isOver(started, 128, since + minutes(159))).toBe(true);
  });
  it("counts the film's own time, not intervals", () => {
    const paused = pause(started, since + minutes(60));
    const again = play(paused, since + hours(5));
    expect(isOver(again, 128, since + hours(6))).toBe(false);
  });
  it("ends after 6 hours when the length is not known", () => {
    expect(isOver(started, null, since + hours(5.9))).toBe(false);
    expect(isOver(started, null, since + hours(6.1))).toBe(true);
  });
  it("waits a day in the lobby or an interval", () => {
    const paused = pause(started, since + minutes(60));
    for (const session of [lobby, paused]) {
      expect(isOver(session, 128, now + hours(23))).toBe(false);
      expect(isOver(session, 128, now + hours(25))).toBe(true);
    }
  });
});
