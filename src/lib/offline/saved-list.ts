import type { Partner } from "@/lib/domain/partner";
import type { Title } from "@/lib/domain/title";
import { kept, savedListKey } from "./names";

/** Raise this when Title changes shape, so an old copy is not read as a new one. */
const version = 1;

export type SavedList = {
  id: string | null;
  titles: Title[];
  partner: Partner;
  joined: boolean;
  owner: boolean;
};

/** Once forgotten, nothing is saved again until the app is opened afresh. */
let forgotten = false;

/** Missing in old browsers, and when the development server is opened over Wi-Fi. */
const possible = () => typeof caches !== "undefined";

export async function saveList(list: SavedList): Promise<void> {
  if (forgotten || !possible()) return;
  const cache = await caches.open(kept.list);
  await cache.put(savedListKey, Response.json({ version, ...list }));
  // Signed out while this was being written.
  if (forgotten) await caches.delete(kept.list);
}

export async function readSavedList(): Promise<SavedList | null> {
  if (!possible()) return null;
  const reply = await caches.match(savedListKey, { cacheName: kept.list });
  if (!reply) return null;
  const { version: saved, ...list } = await reply.json();
  return saved === version ? list : null;
}

/** Nothing of the list stays on a device whose person has signed out or left. */
export async function forgetEverything(): Promise<void> {
  forgotten = true;
  if (!possible()) return;
  await Promise.all(Object.values(kept).map((name) => caches.delete(name)));
}

export const isForgotten = () => forgotten;
