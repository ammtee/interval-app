import { mostMoods, suggestMoods, type Mood } from "./categories.ts";
import type { Found } from "./found.ts";
import type { TitleRegion } from "./title.ts";

const indian = new Set(["hi", "ta", "te", "ml", "kn", "bn", "mr", "pa", "gu", "or", "as", "bh"]);
const animation = 16;

/** The owner's guide in docs/PRODUCT.md, worked out from the original language. */
export function regionFor({ kind, language, genreIds }: Pick<Found, "kind" | "language" | "genreIds">): TitleRegion | null {
  if (kind === "game" || language === null) return null;
  if (language === "en") return "hollywood";
  if (indian.has(language)) return "bollywood";
  if (["ja", "zh", "cn"].includes(language) && genreIds.includes(animation)) return "anime";
  return "international";
}

/* TMDB's genres, in the owner's words. The numbers are TMDB's. */
const screenGenre: Record<number, string> = {
  28: "Action", 10759: "Action", 37: "Action", 10752: "Action", 10768: "Drama",
  12: "Adventure", 35: "Comedy", 80: "Crime", 18: "Drama", 36: "True story", 99: "True story",
  9648: "Mystery & thriller", 53: "Mystery & thriller", 27: "Horror",
  878: "Sci-fi", 10765: "Sci-fi", 14: "Fantasy", 10749: "Romance",
  16: "Family & animation", 10751: "Family & animation", 10762: "Family & animation",
};
/** Said of almost everything, so any other genre says more. */
const vague = new Set(["Drama", "Adventure"]);

/* IGDB's genres and themes, most telling first. Themes are 1000 higher, see igdb/client.ts. */
const gameGenre: [id: number, genre: string][] = [
  [1019, "Horror"], [10, "Sports & racing"], [14, "Sports & racing"], [5, "Shooter"], [12, "RPG"],
  [13, "Co-op & simulation"], [1040, "Co-op & simulation"], [34, "Story"], [2, "Story"],
];

const about = (words: string[], pattern: RegExp) => words.some((word) => pattern.test(word));

/** Never empty, because a title cannot be saved without a genre. The owner can change it. */
export function genreFor(found: Pick<Found, "kind" | "language" | "genreIds">, keywords: string[] = []): string {
  const { kind, genreIds } = found;
  if (kind === "game") {
    return gameGenre.find(([id]) => genreIds.includes(id))?.[1] ?? "Action & adventure";
  }
  if (about(keywords, /\b(based on (a )?true story|biography)\b/i)) return "True story";
  if (about(keywords, /^(sports?|football|soccer|basketball|baseball|boxing|cricket|tennis)\b/i)) return "Sports";
  const anime = regionFor(found) === "anime";
  const genres = genreIds
    .filter((id) => !(anime && id === animation))
    .flatMap((id) => screenGenre[id] ?? []);
  // Animation for families, rather than a cartoon that happens to be a comedy.
  if (genreIds.includes(animation) && genreIds.includes(10751) && !anime) return "Family & animation";
  return genres.find((genre) => !vague.has(genre)) ?? genres[0] ?? "Drama";
}

const moodWords: [Mood, RegExp][] = [
  ["Scary", /\b(horror|haunt\w*|ghosts?|demon\w*|zombies?|slasher|possession|jump scares?)\b/i],
  ["Romantic", /\b(romance|romantic|love|falling in love|rom-?com)\b/i],
  ["Funny", /\b(comedy|parody|satire|spoof|slapstick|hilarious|buddy)\b/i],
  ["Cosy", /\b(christmas|feel.?good|heartwarming|slice of life|iyashikei|cozy|cosy|wholesome)\b/i],
  ["Tense", /\b(suspense\w*|thriller|heist|hostage|serial killer|survival|conspiracy|cat and mouse|tense|kidnapping|manhunt)\b/i],
  ["Epic", /\b(epic|space travel|space opera|superhero|battle|mythology|sword and sorcery|quest|post-apocalyptic future|world war ii)\b/i],
  ["Thoughtful", /\b(philosoph\w*|grief|existential\w*|introspective|thoughtful|thought-provoking|artificial intelligence|mental illness|loss of loved one|coming of age)\b/i],
];
/** Genres that say a mood outright, in TMDB's numbers and IGDB's themes. */
const moodGenres: Record<number, Mood> = {
  35: "Funny", 10749: "Romantic", 27: "Scary", 53: "Tense", 1019: "Scary", 1020: "Tense", 1027: "Funny", 1044: "Romantic",
};

/** Up to three moods, from the genre the owner chose, then TMDB's genres, then its keywords. */
export function moodsFor(genre: string, found: Pick<Found, "genreIds">, keywords: string[]): Mood[] {
  const counted = moodWords
    .map(([mood, pattern]) => ({ mood, hits: keywords.filter((word) => pattern.test(word)).length }))
    .filter(({ hits }) => hits > 0)
    .toSorted((a, b) => b.hits - a.hits)
    .map(({ mood }) => mood);
  const outright = found.genreIds.flatMap((id) => moodGenres[id] ?? []);
  return [...new Set([...suggestMoods(genre), ...outright, ...counted])].slice(0, mostMoods);
}
