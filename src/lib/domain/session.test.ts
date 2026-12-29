import { describe, expect, it } from "vitest";
import {
  cancel,
  clockText,
  countdown,
  filmTime,
  leadMs,
  lobby,
  pause,
  play,
  setReady,
} from "./session";

const now = 1_000_000;
const minutes = (value: number) => value * 60_000;

describe("watching together", () => {
  it("starts only when both are ready", () => {
    const one = setReady(lobby, "partner", true, now);
    expect(one.state).toBe("lobby");
    const both = setReady(one, "you", true, now);
    expect(both).toMatchObject({ state: "playing", startsAt: now + leadMs });
  });
  it("counts 3, 2, 1 and lands on the start", () => {
    const session = play(lobby, now);
    const at = (ms: number) => countdown(session, now + ms);
    expect([0, 999, 1001, 2001, 3001, 3999].map(at)).toEqual([3, 3, 3, 2, 1, 1]);
    expect(at(4000)).toBeNull();
    expect(filmTime(session, now + 4000)).toBe(0);
  });
  it("keeps the same time through an interval", () => {
    const started = play(lobby, now);
    const paused = pause(started, now + leadMs + minutes(25));
    expect(filmTime(paused, now + minutes(500))).toBe(minutes(25));
    const again = play(paused, now + minutes(40));
    expect(filmTime(again, now + minutes(40) + leadMs + 1000)).toBe(minutes(25) + 1000);
  });
  it("goes back to the lobby or the interval when the countdown is cancelled", () => {
    expect(cancel(play({ ...lobby, you: true, partner: true }, now), now + 1000)).toEqual(lobby);
    const paused = pause(play(lobby, now), now + leadMs + minutes(5));
    expect(cancel(play(paused, now + minutes(9)), now + minutes(9) + 500)).toMatchObject({
      state: "paused",
      positionMs: minutes(5),
    });
  });
  it("writes the clock as in the picture", () => {
    expect(clockText(minutes(25) + 10_400)).toBe("0:25:10");
    expect(clockText(minutes(125))).toBe("2:05:00");
  });
});
