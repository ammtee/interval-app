import type { Details } from "./categories";
import { seasonProgress, takeStep, type ProgressStep } from "./progress";
import type { Title } from "./title";

/**
 * One thing a person did to the list. Each says how it should end up, not what to flip, so saving
 * it twice does no harm.
 */
export type Change = { id: string } & (
  | { type: "add"; title: Title }
  /** Only what was changed. */
  | { type: "edit"; details: Partial<Details> }
  | { type: "want"; wanted: boolean; at: number }
  | { type: "finish"; finished: boolean; at: number }
  | { type: "note"; note: string | null }
  | ({ type: "progress" } & ProgressStep)
  | { type: "remove" }
  | { type: "restore" }
);

export type Waiting = { key: number; change: Change };

/** What is known to be saved, and what is still on its way, oldest first. */
export type ListState = {
  saved: Title[];
  /** Removed titles keep their place in `saved`, so undo puts them back where they were. */
  gone: ReadonlySet<string>;
  waiting: Waiting[];
};

export const startList = (titles: Title[]): ListState => ({ saved: titles, gone: new Set(), waiting: [] });

const without = (gone: ReadonlySet<string>, id: string) => new Set([...gone].filter((item) => item !== id));

type Known = Pick<ListState, "saved" | "gone">;

function apply({ saved, gone }: Known, change: Change): Known {
  const { id } = change;
  if (change.type === "remove") return { saved, gone: new Set([...gone, id]) };
  if (change.type === "restore") return { saved, gone: without(gone, id) };
  if (change.type === "add") {
    return { saved: [change.title, ...saved.filter((title) => title.id !== id)], gone: without(gone, id) };
  }
  return { saved: saved.map((title) => (title.id === id ? { ...title, ...update(title, change) } : title)), gone };
}

function update(title: Title, change: Exclude<Change, { type: "add" | "remove" | "restore" }>): Partial<Title> {
  switch (change.type) {
    case "edit":
      // A loose date such as "TBA" gives way to a year.
      return { ...change.details, ...(change.details.releaseYear ? { releaseLabel: null } : {}) };
    case "want":
      return { wants: { ...title.wants, you: change.wanted ? change.at : null } };
    case "finish":
      return change.finished
        ? { status: "finished", finishedAt: change.at }
        : { status: "want", finishedAt: null };
    case "note":
      return { note: change.note };
    case "progress": {
      const seasons = Math.max(title.seasonEpisodes.length, title.progress.length, change.season);
      return {
        progress: Array.from({ length: seasons }, (_, index) => {
          const now = seasonProgress(title, index + 1);
          return index === change.season - 1 ? takeStep(now, change) : now;
        }),
      };
    }
  }
}

/** The list as the screen shows it: what is saved, with everything on its way laid over it. */
export function shown({ saved, gone, waiting }: ListState): Title[] {
  const now = waiting.reduce<Known>((known, { change }) => apply(known, change), { saved, gone });
  return now.gone.size === 0 ? now.saved : now.saved.filter((title) => !now.gone.has(title.id));
}

export function make(state: ListState, key: number, change: Change): ListState {
  return { ...state, waiting: [...state.waiting, { key, change }] };
}

/** It was saved. The server may know the title better than the screen did, as after adding one. */
export function settle(state: ListState, key: number, actual?: Title): ListState {
  const done = state.waiting.find((item) => item.key === key);
  if (!done) return state;
  const known = apply(state, done.change);
  return {
    saved: actual ? known.saved.map((title) => (title.id === actual.id ? actual : title)) : known.saved,
    gone: known.gone,
    waiting: state.waiting.filter((item) => item.key !== key),
  };
}

/** It was not saved. Only this goes, except that nothing can be done to a title that was not added. */
export function takeBack(state: ListState, key: number): ListState {
  const failed = state.waiting.find((item) => item.key === key)?.change;
  if (!failed) return state;
  return {
    ...state,
    waiting: state.waiting.filter(
      (item) => item.key !== key && !(failed.type === "add" && item.change.id === failed.id),
    ),
  };
}

/** The other person took it off the list, so nothing more can be done to it here. */
export function lose(state: ListState, id: string): ListState {
  return {
    saved: state.saved.filter((title) => title.id !== id),
    gone: without(state.gone, id),
    waiting: state.waiting.filter((item) => item.change.id !== id),
  };
}

/** Already added, by the other person or on another device. Theirs is shown in place of this one. */
export function meet(state: ListState, key: number, theirs: Title): ListState {
  const { saved, gone, waiting } = takeBack(state, key);
  return { saved: [theirs, ...saved.filter((title) => title.id !== theirs.id)], gone: without(gone, theirs.id), waiting };
}

/** Only what differs, so details that arrive meanwhile are not overwritten with older ones. */
export function changed(before: Details, after: Details): Partial<Details> {
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  return Object.fromEntries(
    Object.entries(after).filter(([name, value]) => !same(value, before[name as keyof Details])),
  );
}

const newestFirst = (titles: Title[]) => titles.sort((a, b) => b.addedAt - a.addedAt);
const alike = (a: Title, b: Title) => JSON.stringify(a) === JSON.stringify(b);

/**
 * What the database now says about these titles. Changes still on their way stay laid over it. One
 * that was asked for and not found has been taken off the list, but it keeps its place for undo.
 */
export function receive(state: ListState, asked: string[], found: Title[]): ListState {
  const now = new Map(found.map((title) => [title.id, title]));
  const known = new Map(state.saved.map((title) => [title.id, title]));
  const missing = asked.filter((id) => !now.has(id) && known.has(id) && !state.gone.has(id));
  const back = asked.some((id) => now.has(id) && state.gone.has(id));
  const different = found.filter((title) => {
    const before = known.get(title.id);
    return !before || !alike(before, title);
  });
  if (missing.length === 0 && different.length === 0 && !back) return state;

  const added = different.filter((title) => !known.has(title.id));
  const kept = state.saved.map((title) => {
    const next = now.get(title.id);
    return next && !alike(title, next) ? next : title;
  });
  return {
    ...state,
    saved: added.length > 0 ? newestFirst([...added, ...kept]) : kept,
    gone: new Set([...[...state.gone].filter((id) => !now.has(id)), ...missing]),
  };
}

/** The same, for the whole list. */
export function receiveAll(state: ListState, found: Title[]): ListState {
  return receive(state, [...state.saved, ...found].map((title) => title.id), found);
}
