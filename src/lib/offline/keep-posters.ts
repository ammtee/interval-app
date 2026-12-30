import type { Title } from "@/lib/domain/title";
import { kept, keptSize } from "./names";
import { isForgotten } from "./saved-list";

const atOnce = 4;
const keptAt = "x-kept-at";
/** TMDB allows its details to be kept for 6 months. */
const oldMs = 150 * 24 * 60 * 60 * 1000;

type Connection = { type?: string; saveData?: boolean };

/** Not on mobile data, or when the phone was asked to use less. */
function mayDownload(): boolean {
  const { type, saveData } = (navigator as Navigator & { connection?: Connection }).connection ?? {};
  return navigator.onLine && type !== "cellular" && !saveData;
}

/** Saves one small copy of each poster, a few at a time, and lets go of those no longer on the list. */
export async function keepPosters(titles: Pick<Title, "posterUrl">[], signal: AbortSignal): Promise<void> {
  if (typeof caches === "undefined" || isForgotten()) return;
  const wanted = new Set(titles.flatMap(({ posterUrl }) => (posterUrl?.startsWith("https://") ? [keptSize(posterUrl)] : [])));
  const cache = await caches.open(kept.posters);
  for (const request of await cache.keys()) {
    const saved = await cache.match(request);
    const fresh = Date.now() - Number(saved?.headers.get(keptAt)) < oldMs;
    if (!wanted.has(request.url)) await cache.delete(request);
    else if (fresh) wanted.delete(request.url);
  }

  const waiting = [...wanted];
  const work = async () => {
    for (let url = waiting.pop(); url && !signal.aborted && mayDownload(); url = waiting.pop()) {
      try {
        const reply = await fetch(url, { signal, credentials: "omit" });
        if (!reply.ok) continue;
        const headers = { "content-type": reply.headers.get("content-type") ?? "image/jpeg", [keptAt]: String(Date.now()) };
        const copy = new Response(await reply.blob(), { headers });
        if (!isForgotten()) await cache.put(url, copy);
      } catch {
        // The next time the app is opened tries again.
      }
    }
  };
  await Promise.all(Array.from({ length: atOnce }, work));
  if (isForgotten()) await caches.delete(kept.posters);
}
