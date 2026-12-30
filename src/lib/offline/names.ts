import { sizedArt } from "../art/sizes.ts";

/* Shared by the app and the service worker, which are built apart. */

/** Everything private that is kept on this device. All of it goes when somebody signs out. */
export const kept = {
  /** One copy of the list. */
  list: "interval-list",
  /** One small copy of every poster on the list. */
  posters: "interval-posters",
  /** Pictures that were on the screen, in the size they were shown. */
  seen: "interval-seen",
} as const;

/** Only a name inside the cache. Nothing is ever asked for at this address. */
export const savedListKey = "/saved-list";

export const artHosts = ["image.tmdb.org", "images.igdb.com"];

/** The address of the one small copy that is kept, for a picture in any size. */
export function keptSize(src: string): string {
  return sizedArt(src, src.includes("images.igdb.com") ? 264 : 342);
}
