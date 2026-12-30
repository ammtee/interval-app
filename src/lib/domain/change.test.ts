import { describe, expect, it } from "vitest";
import { sampleTitles } from "@/lib/sample/titles";
import { changed, lose, make, meet, receive, receiveAll, settle, shown, startList, takeBack, type Change, type ListState } from "./change";
import type { Title } from "./title";

const [first, second, third] = sampleTitles;
const start = startList([first, second, third]);
const all = (state: ListState, ...changes: Change[]) =>
  changes.reduce((now, change, index) => make(now, index + 1, change), state);
const find = (state: ListState, id: string) => shown(state).find((title) => title.id === id);
const ids = (state: ListState) => shown(state).map((title) => title.id);

const want = (id: string, wanted: boolean): Change => ({ type: "want", id, wanted, at: 50 });
const note = (id: string, text: string): Change => ({ type: "note", id, note: text });
const fresh: Title = { ...first, id: "new", title: "The Meg", tint: null, overview: null };
const add: Change = { type: "add", id: "new", title: fresh };

describe("changes to the list", () => {
  it("show at once, before anything is saved", () => {
    const state = all(start, want(second.id, true), note(second.id, "Soon"));
    expect(find(state, second.id)).toMatchObject({ note: "Soon", wants: { you: 50 } });
    expect(state.saved).toEqual([first, second, third]);
  });
  it("lose only the one that failed", () => {
    const state = all(start, note(first.id, "one"), want(second.id, false), note(third.id, "three"));
    const after = takeBack(state, 2);
    expect(find(after, first.id)?.note).toBe("one");
    expect(find(after, second.id)).toEqual(second);
    expect(find(after, third.id)?.note).toBe("three");
  });
  it("go back to the last one that was saved", () => {
    const state = all(start, note(first.id, "one"), note(first.id, "two"));
    expect(find(takeBack(settle(state, 1), 2), first.id)?.note).toBe("one");
  });
  it("can be settled in any order between titles", () => {
    const state = all(start, note(first.id, "one"), note(second.id, "two"));
    const after = settle(settle(state, 2), 1);
    expect(after.waiting).toEqual([]);
    expect(shown(after)).toEqual(shown(state));
  });
  it("ignore an answer that comes twice", () => {
    const state = settle(all(start, note(first.id, "one")), 1);
    expect(settle(state, 1)).toBe(state);
    expect(takeBack(state, 1)).toBe(state);
  });
});

describe("adding", () => {
  it("keeps an edit on top of the full details when they arrive", () => {
    const state = all(start, add, { type: "edit", id: "new", details: { genre: "Horror" } });
    const after = settle(state, 1, { ...fresh, genre: "Action", overview: "A shark." });
    expect(find(after, "new")).toMatchObject({ genre: "Horror", overview: "A shark." });
    expect(ids(after)[0]).toBe("new");
  });
  it("takes everything done to a title with it when it fails", () => {
    const state = all(start, add, note("new", "Loud"), note(first.id, "stays"));
    const after = takeBack(state, 1);
    expect(find(after, "new")).toBeUndefined();
    expect(after.waiting).toHaveLength(1);
    expect(find(after, first.id)?.note).toBe("stays");
  });
  it("shows the other person's title when they added it first", () => {
    const after = meet(all(start, add), 1, { ...fresh, id: "theirs" });
    expect(ids(after)).toEqual(["theirs", first.id, second.id, third.id]);
  });
});

describe("removing", () => {
  it("undoes into the same place, saved or not", () => {
    const removed = all(start, { type: "remove", id: second.id });
    expect(ids(removed)).toEqual([first.id, third.id]);
    for (const state of [removed, settle(removed, 1)]) {
      const back = make(state, 2, { type: "restore", id: second.id });
      expect(shown(back)).toEqual([first, second, third]);
      expect(shown(settle(settle(back, 1), 2))).toEqual([first, second, third]);
    }
  });
  it("brings the title back when it was not saved", () => {
    expect(shown(takeBack(all(start, { type: "remove", id: second.id }), 1))).toEqual([first, second, third]);
  });
  it("drops a title the other person removed, with what was waiting for it", () => {
    const after = lose(all(start, note(second.id, "one"), want(first.id, false)), second.id);
    expect(ids(after)).toEqual([first.id, third.id]);
    expect(after.waiting).toHaveLength(1);
  });
});

describe("details, finishing and episodes", () => {
  it("a year takes the place of a loose date", () => {
    const loose = startList([{ ...first, releaseYear: null, releaseLabel: "TBA" }]);
    const edit = (details: object): Change => ({ type: "edit", id: first.id, details });
    expect(find(all(loose, edit({ releaseYear: 2028 })), first.id)).toMatchObject({ releaseYear: 2028, releaseLabel: null });
    expect(find(all(loose, edit({ genre: "Drama" })), first.id)?.releaseLabel).toBe("TBA");
  });
  it("only what was changed is sent", () => {
    const { title, kind, region, genre, releaseYear, moods, moodsSuggested } = first;
    const before = { title, kind, region, genre, releaseYear, moods, moodsSuggested };
    expect(changed(before, { ...before, moods: [...moods] })).toEqual({});
    expect(changed(before, { ...before, genre: "Drama" })).toEqual({ genre: "Drama" });
  });
  it("finishing can be taken back", () => {
    const done = all(start, { type: "finish", id: first.id, finished: true, at: 9 });
    expect(find(done, first.id)).toMatchObject({ status: "finished", finishedAt: 9 });
    const back = make(done, 2, { type: "finish", id: first.id, finished: false, at: 10 });
    expect(find(back, first.id)).toMatchObject({ status: "want", finishedAt: null });
  });
  it("an episode in a later season leaves the others alone", () => {
    const dark = sampleTitles.find((title) => title.id === "dark")!;
    const state = all(startList([dark]), { type: "progress", id: "dark", season: 2, step: "together", episode: 1 });
    expect(find(state, "dark")?.progress).toEqual([{ you: 5, partner: 4 }, { you: 1, partner: 1 }, { you: 0, partner: 0 }]);
  });
});

describe("hearing from the other phone", () => {
  const hers = { ...second, wants: { ...second.wants, partner: 70 } };

  it("shows it, and leaves everything else as it was", () => {
    const after = receive(start, [second.id], [hers]);
    expect(find(after, second.id)?.wants.partner).toBe(70);
    expect(ids(after)).toEqual(ids(start));
    expect(after.saved[0]).toBe(start.saved[0]);
  });
  it("keeps what is still on its way on top", () => {
    const after = receive(all(start, want(second.id, true)), [second.id], [hers]);
    expect(find(after, second.id)?.wants).toEqual({ you: 50, partner: 70 });
    expect(find(takeBack(after, 1), second.id)).toEqual(hers);
  });
  it("adds a new title where its date puts it, once", () => {
    const newest = { ...fresh, addedAt: first.addedAt + 1 };
    const after = receive(start, ["new"], [newest]);
    expect(ids(after)).toEqual(["new", first.id, second.id, third.id]);
    expect(receive(after, ["new"], [newest])).toBe(after);
  });
  it("hides a title that was taken off, and brings it back to the same place", () => {
    const after = receive(start, [second.id], []);
    expect(ids(after)).toEqual([first.id, third.id]);
    expect(ids(receive(after, [second.id], [second]))).toEqual(ids(start));
  });
  it("does not bring back a title you are taking off", () => {
    const after = receive(all(start, { type: "remove", id: second.id }), [second.id], [hers]);
    expect(ids(after)).toEqual([first.id, third.id]);
  });
  it("does not lose a title you are adding when the whole list arrives", () => {
    const after = receiveAll(all(start, add), [first, third]);
    expect(ids(after)).toEqual(["new", first.id, third.id]);
  });
  it("changes nothing when nothing is new", () => {
    expect(receiveAll(start, structuredClone([first, second, third]))).toBe(start);
  });
});
