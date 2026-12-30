import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import type { ReadableStream } from "node:stream/web";
import { createGunzip } from "node:zlib";

/* IMDb's own daily file, for personal and non-commercial use. Never read IMDb's pages. */
const file = "https://datasets.imdbws.com/title.ratings.tsv.gz";
const heading = "tconst\taverageRating\tnumVotes";

export type ImdbRating = { rating: number; votes: number };

/** One line: "tt0816692	8.7	2400000". */
export function parseRating(line: string): ({ id: string } & ImdbRating) | null {
  const [id, rating, votes] = line.split("\t");
  const parsed = { id, rating: Number(rating), votes: Number(votes) };
  const good = /^tt\d+$/.test(id) && rating && votes && parsed.rating >= 0 && parsed.rating <= 10 && Number.isInteger(parsed.votes);
  return good ? parsed : null;
}

/** Reads past every line and keeps only the titles asked for. The file itself is never stored. */
export async function ratingsIn(lines: AsyncIterable<string>, wanted: ReadonlySet<string>): Promise<Map<string, ImdbRating>> {
  const found = new Map<string, ImdbRating>();
  let first = true;
  for await (const line of lines) {
    if (first) {
      first = false;
      if (line.trim() !== heading) throw new Error("IMDb changed its ratings file, so nothing was updated");
      continue;
    }
    if (!wanted.has(line.slice(0, line.indexOf("\t")))) continue;
    const row = parseRating(line);
    if (row) found.set(row.id, { rating: row.rating, votes: row.votes });
  }
  return found;
}

export async function imdbRatings(wanted: ReadonlySet<string>): Promise<Map<string, ImdbRating>> {
  if (wanted.size === 0) return new Map();
  const reply = await fetch(file, { signal: AbortSignal.timeout(120_000) });
  if (!reply.ok || !reply.body) throw new Error(`IMDb replied ${reply.status}`);
  const packed = Readable.fromWeb(reply.body as ReadableStream);
  const text = createGunzip();
  packed.on("error", (error) => text.destroy(error));
  return ratingsIn(createInterface({ input: packed.pipe(text), crlfDelay: Infinity }), wanted);
}
