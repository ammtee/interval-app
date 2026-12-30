import { sizedArt } from "./sizes";

/** Next asks this for every picture, so Vercel's own resizing is never used. */
export default function artLoader({ src, width }: { src: string; width: number }): string {
  return sizedArt(src, width);
}
