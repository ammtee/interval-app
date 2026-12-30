"use server";

import { z } from "zod";
import { tintOf } from "@/lib/art/tint";
import { foundKey, parseFoundKey, type FoundDetails } from "@/lib/domain/found";
import type { Seed } from "@/lib/domain/match";
import type { AddProgress, Answer } from "@/lib/domain/review";
import { toRow } from "@/lib/domain/to-row";
import { gameDetails } from "@/lib/igdb/client";
import { sampleMode } from "@/lib/sample-mode";
import { createClient, signedInId } from "@/lib/supabase/server";
import { tmdbDetails } from "@/lib/tmdb/client";
import { changeKept, importOpen, readKept, readMatches } from "./files";

const art = z.string().max(300).refine(
  (url) => url.startsWith("https://image.tmdb.org/") || url.startsWith("https://images.igdb.com/"),
);
const choice = z.object({
  key: z.string().refine((key) => parseFoundKey(key) !== null),
  title: z.string().max(500),
  year: z.number().int().nullable(),
  kind: z.enum(["movie", "series", "game"]),
  posterUrl: art.nullable(),
  overview: z.string().max(10_000).nullable(),
});
const given = z.object({
  index: z.number().int().min(0).max(10_000),
  /** Null takes the answer back. */
  answer: z.array(choice).max(20).nullable(),
});

/** Keeps one answer on this computer. Nothing reaches the list yet. */
export async function keepAnswer(index: number, answer: Answer | null): Promise<boolean> {
  if (!importOpen) return false;
  if (sampleMode) return true;
  const checked = given.safeParse({ index, answer });
  if (!checked.success || !(await signedInId(await createClient()))) return false;
  await changeKept((kept) => {
    const answers = { ...kept.answers };
    if (checked.data.answer === null) delete answers[index];
    else answers[index] = checked.data.answer;
    return { ...kept, answers };
  });
  return true;
}

/** Small enough that each step takes a few seconds, and a failure loses little. */
const atOnce = 20;

type Wanted = { index: number; seed: Seed; details: FoundDetails | null; tint: string | null };

/**
 * Adds the next few titles, and says how far it has come. Called until everything is in. What is
 * already on the list is passed over, so calling it again never adds anything twice.
 */
export async function addNext(): Promise<AddProgress | { problem: string }> {
  if (!importOpen) return { problem: "The import runs only on your own computer." };
  if (sampleMode) return { added: 1, total: 1 };
  const supabase = await createClient();
  const me = await signedInId(supabase);
  if (!me) return { problem: "Sign in again, then carry on." };
  const opened = await supabase.rpc("open_list");
  if (opened.error || !opened.data) return { problem: "Your list did not open. Try again." };
  const list = z.uuid().parse(opened.data);

  const [matches, { answers, unwanted }] = await Promise.all([readMatches(), readKept()]);
  if (!matches) return { problem: "There is nothing to add. Run npm run import first." };
  if (matches.some((match) => !match.sure && !answers[match.index])) {
    return { problem: "Some titles still need an answer." };
  }

  // Finish the want bars of a step that was cut short.
  const want = async (ids: string[]) => {
    if (ids.length === 0) return true;
    const { error } = await supabase.from("wants").insert(ids.map((title_id) => ({ title_id })));
    if (error && error.code !== "23505") return false;
    await changeKept((kept) => ({ ...kept, unwanted: [] }));
    return true;
  };
  for (const id of unwanted) if (!(await want([id]))) return { problem: "A title was added, but not marked as wanted. Try again." };

  // By key, so a title picked twice is added once.
  const wanted = new Map<string, Wanted>();
  for (const { index, seed, sure, details, tint } of matches) {
    if (sure) wanted.set(sure, { index, seed, details, tint });
  }
  for (const { index, seed, sure } of matches) {
    for (const { key } of sure ? [] : answers[index]) {
      if (!wanted.has(key)) wanted.set(key, { index, seed, details: null, tint: null });
    }
  }

  // Removed titles count too. The owner took those off on purpose.
  const there = await supabase.from("titles").select("tmdb_type, tmdb_id, igdb_id").eq("list_id", list);
  if (there.error) return { problem: "Your list could not be read. Try again." };
  const known = new Set(there.data.map((row) => (row.igdb_id ? `game-${row.igdb_id}` : `${row.tmdb_type}-${row.tmdb_id}`)));
  const left = [...wanted].filter(([key]) => !known.has(key));
  const step = left.slice(0, atOnce);
  if (step.length === 0) return { added: wanted.size, total: wanted.size };

  const now = Date.now();
  let rows;
  try {
    rows = await Promise.all(step.map(async ([key, { index, seed, details: ready, tint: readyTint }]) => {
      const { source, sourceId } = parseFoundKey(key)!;
      const details = ready ?? (source === "game" ? await gameDetails(sourceId) : await tmdbDetails(source, sourceId));
      if (foundKey(details) !== key) throw new Error(`Asked for ${key} and got another`);
      const picture = details.cleanPosterUrl ?? details.posterUrl;
      return {
        ...toRow(seed, details, readyTint ?? (picture && (await tintOf(picture)))),
        list_id: list,
        details_at: new Date(now).toISOString(),
        // A second apart, so "recently added" follows the order of the notes.
        created_at: new Date(now - index * 1000).toISOString(),
      };
    }));
  } catch (error) {
    console.error("The import stopped:", (error as Error).message);
    return { problem: "TMDB or IGDB did not answer. Nothing was lost. Try again." };
  }

  const added = await supabase.from("titles").insert(rows).select("id");
  if (added.error) {
    console.error("The import stopped:", added.error.message);
    return { problem: "Those titles were not saved. Try again." };
  }
  const ids = added.data.map(({ id }) => id as string);
  await changeKept((kept) => ({ ...kept, unwanted: ids }));
  if (!(await want(ids))) return { problem: "Some titles were added, but not marked as wanted. Try again." };
  return { added: wanted.size - left.length + step.length, total: wanted.size };
}
