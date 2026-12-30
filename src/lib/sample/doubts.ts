import type { Choice, Doubt } from "@/lib/domain/review";

const choice = (key: string, title: string, year: number | null, kind: Choice["kind"], art?: string): Choice => ({
  key, title, year, kind,
  posterUrl: art ? `/sample/${art}.svg` : null,
  overview: "A sample description, long enough to run over a second line on a phone and show where it is cut.",
});

/** For the browser tests and for looking at the review screen. */
export const sampleDoubts: Doubt[] = [
  {
    index: 1, title: "Westworld", facts: "1973, movie",
    check: "Listed twice in your note, so you may also want the 2016 series.",
    reasons: ["Your notes have a question about it"],
    choices: [
      choice("movie-1", "Westworld", 1973, "movie", "dark"),
      choice("tv-2", "Westworld", 2016, "series", "menu"),
      choice("game-3", "Westworld Awakening", 2019, "game", "horizon"),
      choice("movie-4", "Futureworld", 1976, "movie", "martian"),
      choice("movie-5", "Beyond Westworld", 1980, "movie"),
    ],
  },
  {
    index: 2, title: "Aladdin", facts: "2019, movie", check: null,
    reasons: ["Two or more share this name and year"],
    choices: [choice("movie-6", "Aladdin", 2019, "movie", "whiplash"), choice("movie-7", "Aladdin", 2019, "movie")],
  },
  { index: 3, title: "Night Train 47", facts: null, check: null, reasons: ["Nobody has identified this one yet"], choices: [] },
];
