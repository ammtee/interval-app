import type { PublicTitle } from "@/lib/public/titles";
import { sampleTitles } from "./titles";

/** What friends would see of the sample titles. The score is sample text. */
export const samplePublicTitles: PublicTitle[] = sampleTitles
  .filter((title) => title.status === "want")
  .map(({ title, kind, region, genre, releaseYear, releaseLabel, posterUrl, tint }) => ({
    title, kind, region, genre, releaseYear, releaseLabel, posterUrl, tint,
    tmdbRating: kind === "game" ? null : 7,
  }));
