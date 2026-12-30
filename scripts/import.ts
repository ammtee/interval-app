/*
 * Finds the titles in data/seed.json on TMDB and IGDB. It never touches the database.
 *   npm run import -- --dry-run   30 mixed titles, and a page to look at
 *   npm run import                all of them, into data/matches.json, and the same page
 * Anything in doubt is left for the owner to settle at /import.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { foundKey, type Found, type FoundDetails } from "../src/lib/domain/found.ts";
import { judge, type Seed, type Verdict } from "../src/lib/domain/match.ts";
import { gameDetails, searchGames } from "../src/lib/igdb/client.ts";
import { searchMovies, searchSeries, tmdbDetails } from "../src/lib/tmdb/client.ts";
import { tintOf } from "../src/lib/art/tint.ts";
import { sizedArt } from "../src/lib/art/sizes.ts";

const dryTitles = [
  "Interstellar", "Whiplash", "The Menu", "Dark", "Jersey", "Klaus", "Your Lie in April", "Horizon Zero Dawn", "Westworld", "Aladdin",
];

/** Other titles that the notes mention by name, so they stand beside the first guess. */
const alsoNamed: Record<string, string[]> = {
  Westworld: ["Futureworld"],
};

export type Match = Verdict & { index: number; seed: Seed; details: FoundDetails | null; tint: string | null };

const everywhere = async (name: string): Promise<Found[]> =>
  (await Promise.all([searchMovies(name), searchSeries(name), searchGames(name)])).flat();

async function look(seed: Seed): Promise<Verdict> {
  const year = seed.release_year ?? undefined;
  const own =
    seed.kind === "movie" ? (await Promise.all([searchMovies(seed.title, year), searchMovies(seed.title)])).flat()
    : seed.kind === "series" ? (await Promise.all([searchSeries(seed.title, year), searchSeries(seed.title)])).flat()
    : seed.kind === "game" ? await searchGames(seed.title)
    : [];
  const first = judge(seed, own);
  if (first.sure) return first;

  const verdict = judge(seed, [...own, ...(await everywhere(seed.title))]);
  const named = await Promise.all((alsoNamed[seed.title] ?? []).map(async (name) => {
    const best = judge({ ...seed, title: name, kind: "unsorted", release_year: null }, await everywhere(name));
    return best.candidates.slice(0, 1);
  }));
  const extra = named.flat();
  const keys = new Set(extra.map(foundKey));
  const [top, ...rest] = verdict.candidates.filter((found) => !keys.has(foundKey(found)));
  return { ...verdict, candidates: [...(top ? [top] : []), ...extra, ...rest].slice(0, 6) };
}

async function match(seed: Seed, index: number): Promise<Match> {
  const verdict = await look(seed);
  const chosen = verdict.candidates.find((found) => foundKey(found) === verdict.sure);
  if (!chosen) return { index, seed, ...verdict, details: null, tint: null };
  const details = chosen.source === "game"
    ? await gameDetails(chosen.sourceId)
    : await tmdbDetails(chosen.source, chosen.sourceId);
  const art = details.cleanPosterUrl ?? details.posterUrl;
  return { index, seed, ...verdict, details, tint: art && (await tintOf(art)) };
}

/** A few at a time, in order. One failure is reported at the end and stops nothing else. */
async function inTurn<In, Out>(items: In[], atOnce: number, work: (item: In) => Promise<Out>): Promise<(Out | Error)[]> {
  const results: (Out | Error)[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: atOnce }, async () => {
    while (next < items.length) {
      const at = next++;
      results[at] = await work(items[at]).catch((error: unknown) => error instanceof Error ? error : new Error("Failed"));
    }
  }));
  return results;
}

const safe = (text: string) => text.replace(/[&<>"]/g, (sign) => `&#${sign.charCodeAt(0)};`);
const kindWord = { movie: "movie", series: "season", game: "game", unsorted: "nobody knows" };

function page(matches: Match[]): string {
  const art = (found: Found, chosen: boolean, tint: string | null) => `<figure class="${chosen ? "chosen" : ""}">
    ${found.posterUrl ? `<img loading="lazy" alt="" src="${safe(sizedArt(found.posterUrl, 342))}">` : `<div class="blank">No artwork</div>`}
    <figcaption>${safe(found.title)}<span>${found.year ?? "No year"}, ${kindWord[found.kind]}</span>${tint ? `<i style="background:${tint}"></i>` : ""}</figcaption></figure>`;
  const row = ({ seed, sure, reasons, candidates, tint }: Match) => `<li>
    <div><h3>${safe(seed.title)}</h3><p>${seed.release_year ?? seed.release_label ?? "No year"}, ${kindWord[seed.kind]}</p>
    ${seed.check ? `<p class="check">${safe(seed.check)}</p>` : ""}${reasons.map((reason) => `<p>${safe(reason)}.</p>`).join("")}</div>
    <div class="art">${candidates.filter((found) => !sure || foundKey(found) === sure).map((found) => art(found, foundKey(found) === sure, tint)).join("") || "<p>Nothing found.</p>"}</div></li>`;
  const sure = matches.filter((item) => item.sure);
  const unsure = matches.filter((item) => !item.sure);
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Matches, Interval</title><style>
body{margin:0;padding:40px 24px;background:#121211;color:#f2f0eb;font:16px/1.5 Poppins,system-ui,sans-serif}main{max-width:1100px;margin:auto}
h1{font-size:32px;margin:0}h2{font-size:24px;margin:56px 0 8px}h3{font-size:17px;margin:0}p,span{color:#a6a29a;margin:2px 0;font-size:14px}.check{color:#f2f0eb}
ul{list-style:none;padding:0;margin:0}.unsure li{display:grid;grid-template-columns:280px 1fr;gap:24px;padding:20px 0;border-top:1px solid #2e2c2a}
.art{display:flex;gap:12px;flex-wrap:wrap}.sure{display:grid;grid-template-columns:repeat(auto-fill,minmax(138px,1fr));gap:28px 12px}
figure{margin:0;width:120px}.sure figure{width:138px}img,.blank{display:block;width:100%;aspect-ratio:2/3;object-fit:cover;border-radius:6px;background:#262422}
.blank{display:grid;place-items:center;color:#a6a29a;font-size:14px}figcaption{font-size:14px;margin-top:6px}figcaption span{display:block}i{display:block;height:10px;border-radius:3px;margin-top:6px}
.sure li>div:first-child{display:none}@media(max-width:700px){.unsure li{grid-template-columns:1fr}}
</style><main><h1>${matches.length} titles looked up</h1><p>Nothing has been saved. The bar under a sure match is the colour its page will have.</p>
<h2>Sure, ${sure.length}</h2><p>Same name, year and kind, and nothing else fits. Tell me if any picture is the wrong title.</p><ul class="sure">${sure.map(row).join("")}</ul>
<h2>For you to decide, ${unsure.length}</h2><p>The likeliest is first. You choose these on the review screen, not here.</p><ul class="unsure">${unsure.map(row).join("")}</ul></main></html>`;
}

const dry = process.argv.includes("--dry-run");
const seeds: Seed[] = JSON.parse(await readFile(new URL("../data/seed.json", import.meta.url), "utf8"));
const wanted = seeds.map((seed, index) => ({ seed, index })).filter(({ seed }) => !dry || dryTitles.includes(seed.title));
const results = await inTurn(wanted, 8, ({ seed, index }) => match(seed, index));

const matches = results.filter((result): result is Match => !(result instanceof Error));
results.forEach((result, at) => {
  if (result instanceof Error) console.error(`Failed: ${wanted[at].seed.title}: ${result.message}`);
});
const output = new URL("../compare-output/", import.meta.url);
await mkdir(output, { recursive: true });
await writeFile(new URL(dry ? "dry-run.html" : "matches.html", output), page(matches));

const sure = matches.filter((item) => item.sure);
console.log(`${matches.length} of ${wanted.length} looked up. Sure: ${sure.length}. To decide: ${matches.length - sure.length}.`);
console.log(`Sure without artwork: ${sure.filter((item) => !item.details?.posterUrl).length}. Sure without a tint: ${sure.filter((item) => !item.tint).length}.`);
for (const { seed, sure: key, reasons, candidates } of dry ? matches : []) {
  console.log(key ? "sure  " : "decide", seed.title, "|", reasons.join("; ") || key, "|", candidates.length);
}
// A run with gaps must not look finished.
if (matches.length < wanted.length) process.exitCode = 1;
else if (!dry) await writeFile(new URL("../data/matches.json", import.meta.url), JSON.stringify(matches, null, 1));
