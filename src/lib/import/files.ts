import "server-only";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { FoundDetails } from "@/lib/domain/found";
import type { Seed, Verdict } from "@/lib/domain/match";
import type { Answers } from "@/lib/domain/review";
import { sampleMode } from "@/lib/sample-mode";

/** The import runs on the owner's computer only. On the live site it does not exist. */
export const importOpen = !process.env.VERCEL && (process.env.NODE_ENV === "development" || sampleMode);

/** One line of data/matches.json, as scripts/import.ts writes it. */
export type Match = Verdict & { index: number; seed: Seed; details: FoundDetails | null; tint: string | null };

/** Titles saved whose want bar is still to be filled, in case the two are cut apart. */
type Kept = { answers: Answers; unwanted: string[] };

const file = (name: string) => path.join(/*turbopackIgnore: true*/ process.cwd(), "data", name);

async function read<Data>(name: string): Promise<Data | null> {
  try {
    return JSON.parse(await readFile(file(name), "utf8")) as Data;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export const readMatches = () => read<Match[]>("matches.json");
export const readKept = async (): Promise<Kept> =>
  (await read<Kept>("answers.json")) ?? { answers: {}, unwanted: [] };

let queue: Promise<unknown> = Promise.resolve();
/** One change at a time, so two quick taps cannot undo each other. */
export function changeKept(change: (kept: Kept) => Kept): Promise<void> {
  const next = queue.then(async () => {
    await writeFile(file("answers.json"), JSON.stringify(change(await readKept()), null, 1));
  });
  queue = next.catch(() => {});
  return next;
}
