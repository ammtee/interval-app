import { foundKey, type Found } from "./found.ts";
import { plain } from "./search.ts";
import { regionFor } from "./suggest.ts";
import type { TitleKind, TitleRegion } from "./title.ts";

/** One line of data/seed.json. */
export type Seed = {
  title: string;
  kind: TitleKind | "unsorted";
  region: TitleRegion | null;
  genre: string;
  release_year: number | null;
  release_label?: string | null;
  check?: string | null;
};

export type Verdict = {
  /** Set only when nothing about it is in doubt. */
  sure: string | null;
  /** Why the owner has to decide. Empty when it is sure. */
  reasons: string[];
  /** The likeliest first. */
  candidates: Found[];
};

const mostCandidates = 6;

const sameName = (seed: Seed, found: Found) => {
  const wanted = plain(seed.title);
  return [found.title, found.originalTitle].some((name) => name !== null && plain(name) === wanted);
};

/** One name holds the other, such as "The Office" and "The Office: An American Workplace". */
const nearName = (seed: Seed, found: Found) => {
  const [wanted, name] = [` ${plain(seed.title)} `, ` ${plain(found.title)} `];
  return name.trim() !== "" && (wanted.includes(name) || name.includes(wanted));
};

const yearsApart = (seed: Seed, found: Found) =>
  seed.release_year === null || found.year === null ? 50 : Math.abs(seed.release_year - found.year);

/** Decides whether a title from the notes was found beyond doubt. A doubt is never settled here. */
export function judge(seed: Seed, results: Found[]): Verdict {
  const all = [...new Map(results.map((found) => [foundKey(found), found])).values()];
  const score = (found: Found) =>
    (sameName(seed, found) ? 100 : nearName(seed, found) ? 50 : 0) -
    (found.posterUrl ? 0 : 60) +
    (found.kind === seed.kind ? 40 : 0) +
    Math.max(0, 40 - 20 * yearsApart(seed, found)) +
    Math.min(20, Math.log10(found.votes + 1) * 5);
  const candidates = all.toSorted((a, b) => score(b) - score(a)).slice(0, mostCandidates);

  const reasons: string[] = [];
  if (seed.kind === "unsorted") reasons.push("Nobody has identified this one yet");
  if (seed.check) reasons.push("Your notes have a question about it");

  const named = all.filter((found) => found.kind === seed.kind && sameName(seed, found));
  const exact = named.filter((found) => yearsApart(seed, found) === 0);
  if (seed.kind !== "unsorted") {
    if (all.length === 0) reasons.push("Nothing was found");
    else if (named.length === 0) reasons.push("The name is not quite the same");
    else if (exact.length === 0) reasons.push("The year is different");
    else if (exact.length > 1) reasons.push("Two or more share this name and year");
  }
  if (exact.length === 1) {
    const [only] = exact;
    if (named.some((other) => other !== only && yearsApart(seed, other) === 1 && other.votes > only.votes)) {
      reasons.push("A better-known one with this name came out a year apart");
    }
    if (all.some((other) =>
      other !== only && other.kind === seed.kind && nearName(seed, other) &&
      yearsApart(seed, other) === 0 && other.votes > 50 && other.votes > only.votes * 10,
    )) {
      reasons.push("A better-known one has a similar name and the same year");
    }
    if (!only.posterUrl) reasons.push("It has no artwork, so it may be an empty copy");
    if (seed.kind !== "game" && regionFor(only) !== seed.region) {
      reasons.push("The language does not fit the region");
    }
  }
  return {
    sure: reasons.length === 0 && exact.length === 1 ? foundKey(exact[0]) : null,
    reasons,
    candidates,
  };
}
