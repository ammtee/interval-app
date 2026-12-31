/*
 * SAMPLE TEXT for phase 1 only. The ratings, lengths, episodes and notes come from the design
 * pictures. Never import this file as data. Phase 2 replaces it with the database.
 */
import seed from "../../../data/seed.json";
import { suggestMoods } from "@/lib/domain/categories";
import type { Partner } from "@/lib/domain/partner";
import { findOnList, type SearchResult } from "@/lib/domain/search";
import type { Title } from "@/lib/domain/title";

/** The day the pictures were drawn, so the sample screens never change by themselves. */
export const sampleToday = "2026-12-30";

export const samplePartner: Partner = { label: "Her", pronoun: "she" };

type Sample = Partial<Omit<Title, "wants" | "posterUrl">> &
  Pick<Title, "title" | "kind" | "region" | "genre" | "releaseYear"> & {
    art?: string;
    /** For "both", a higher number is a newer match. */
    want?: "you" | "partner" | number;
  };

const movie = (
  title: string,
  releaseYear: number,
  genre: string,
  extra: Partial<Sample> = {},
): Sample => ({ title, kind: "movie", region: "hollywood", genre, releaseYear, ...extra });
const series = (
  title: string,
  releaseYear: number,
  genre: string,
  extra: Partial<Sample> = {},
): Sample => ({ title, kind: "series", region: "hollywood", genre, releaseYear, ...extra });
const game = (
  title: string,
  releaseYear: number | null,
  genre: string,
  extra: Partial<Sample> = {},
): Sample => ({ title, kind: "game", region: null, genre, releaseYear, ...extra });

/** Midday, so the day is the same in every time zone the two of them use. */
const finished = (month: number, day: number): Partial<Sample> => ({
  status: "finished",
  finishedAt: Date.UTC(2026, month - 1, day, 12),
});

/** Most recently added first. */
const samples: Sample[] = [
  // From the pictures.
  movie("Interstellar", 2014, "Sci-fi", { art: "interstellar", tint: "#0C2436", imdbRating: 8.7, runtimeMin: 169, want: 12 }),
  movie("The Martian", 2015, "Sci-fi", { art: "martian", tint: "#3A130A", imdbRating: 8, runtimeMin: 144, want: "you" }),
  movie("Her", 2013, "Sci-fi", { imdbRating: 8 }),
  movie("La La Land", 2016, "Romance", { art: "lalaland", tint: "#130F36", imdbRating: 8, runtimeMin: 128, want: 11 }),
  movie("The Lunchbox", 2013, "Romance", { region: "bollywood", art: "lunchbox", tint: "#3D150A", imdbRating: 7.8, runtimeMin: 104, want: 10 }),
  movie("Hi Nanna", 2023, "Romance", { region: "bollywood", want: "partner" }),
  movie("Klaus", 2019, "Family & animation", { art: "klaus", tint: "#12233F", imdbRating: 8.2, runtimeMin: 96, want: 9 }),
  movie("Luck", 2022, "Family & animation", { imdbRating: 6.3 }),
  movie("Leap!", 2016, "Family & animation", { imdbRating: 6.8 }),
  movie("Whiplash", 2014, "Drama", {
    art: "whiplash",
    tint: "#2C1006",
    imdbRating: 8.5,
    runtimeMin: 107,
    want: "partner",
    overview:
      "A young drummer pushes himself to breaking point for a teacher who accepts nothing short of perfect.",
    note: "Watch with the good speakers",
  }),
  movie("Twisters", 2024, "Action", { art: "twisters", tint: "#1A2420", imdbRating: 6.5, runtimeMin: 122, want: 8 }),
  movie("The Menu", 2022, "Mystery & thriller", { art: "menu", tint: "#111816", imdbRating: 7.2, runtimeMin: 107, want: 6 }),
  movie("Jersey", 2022, "Sports", { region: "bollywood", art: "jersey", tint: "#062620", ...finished(11, 6) }),
  series("Your Lie in April", 2014, "Drama", { region: "anime", art: "april", tint: "#1E1438", imdbRating: 8.5, runtimeMin: 23, seasonEpisodes: [22], want: 7 }),
  series("Dark", 2017, "Mystery & thriller", { region: "international", art: "dark", tint: "#0A1413", imdbRating: 8.7, runtimeMin: 50, seasonEpisodes: [10, 8, 8], progress: [{ you: 5, partner: 4 }] }),
  game("Horizon Zero Dawn", 2017, "Action & adventure", { art: "horizon", tint: "#1C1829", ...finished(12, 28) }),

  // Dark, Klaus and La La Land are both finished and still wanted in the pictures. Here they are
  // still wanted, so these three stand in for them on Finished.
  series("Fargo", 2014, "Crime", finished(12, 19)),
  movie("Speed", 1994, "Action", finished(12, 12)),
  movie("Die Hard", 1988, "Action", finished(11, 22)),

  // From data/seed.json, without artwork.
  movie("Arrival", 2016, "Sci-fi", { want: 5 }),
  movie("Contact", 1997, "Sci-fi"),
  movie("Westworld", 1973, "Sci-fi"),
  movie("The Matrix", 1999, "Sci-fi"),
  movie("E.T. the Extra-Terrestrial", 1982, "Sci-fi"),
  movie("Star Trek", 2009, "Sci-fi", { want: 4 }),
  movie("Blade Runner 2049", 2017, "Sci-fi"),
  movie("Edge of Tomorrow", 2014, "Sci-fi"),
  movie("Jurassic Park", 1993, "Sci-fi"),
  movie("Inception", 2010, "Sci-fi", { want: "you" }),
  movie("Ex Machina", 2015, "Sci-fi"),
  movie("District 9", 2009, "Sci-fi"),
  movie("Minority Report", 2002, "Sci-fi"),
  movie("Avatar", 2009, "Sci-fi"),
  movie("Gravity", 2013, "Sci-fi"),
  movie("Looper", 2012, "Sci-fi"),
  movie("Moon", 2009, "Sci-fi"),
  movie("Notting Hill", 1999, "Romance", { want: "partner" }),
  movie("When Harry Met Sally", 1989, "Romance"),
  movie("About Time", 2013, "Romance"),
  movie("Titanic", 1997, "Romance"),
  movie("Casablanca", 1942, "Romance"),
  movie("Before Sunrise", 1995, "Romance"),
  movie("Sleepless in Seattle", 1993, "Romance"),
  movie("Jab We Met", 2007, "Romance", { region: "bollywood" }),
  movie("Zootopia", 2016, "Family & animation"),
  movie("Toy Story", 1995, "Family & animation"),
  movie("Shrek", 2001, "Family & animation"),
  movie("Finding Nemo", 2003, "Family & animation"),
  movie("Ratatouille", 2007, "Family & animation"),
  movie("Coco", 2017, "Family & animation", { want: 3 }),
  series("Stranger Things", 2016, "Sci-fi", { want: 2 }),
  series("Sherlock", 2010, "Mystery & thriller", { want: "you" }),
  series("That Time I Got Reincarnated as a Slime", 2018, "Fantasy", { region: "anime" }),
  series(
    "Didn't I Say to Make My Abilities Average in the Next Life",
    2021,
    "Fantasy",
    { region: "anime", want: "partner" },
  ),
  series("Kagurabachi", 2027, "Action", { region: "anime", releaseLabel: "April 2027" }),
  game("Stardew Valley", 2016, "Co-op & simulation", { want: 1 }),
  game("Firewatch", 2016, "Story"),
  game("Hollow Knight", 2017, "Action & adventure"),
  game("Night Signal", null, "Horror", { releaseLabel: "TBA" }),
];

function slug(title: string): string {
  return title
    .toLowerCase()
    .replace(/['.]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const few: Title[] = samples.map(({ art, want, ...sample }, index) => ({
  sourceKey: null,
  releaseDate: null,
  releaseLabel: null,
  status: "want",
  imdbRating: null,
  runtimeMin: null,
  seasonEpisodes: [],
  progress: [],
  platforms: [],
  tint: null,
  cleanPosterUrl: null,
  backdropUrl: null,
  overview: null,
  note: null,
  finishedAt: null,
  moods: suggestMoods(sample.genre),
  moodsSuggested: true,
  ...sample,
  id: slug(sample.title),
  posterUrl: art ? `/sample/${art}.svg` : null,
  addedAt: samples.length - index,
  wants: {
    you: typeof want === "number" ? want : want === "you" ? 1 : null,
    partner: typeof want === "number" ? want : want === "partner" ? 1 : null,
  },
}));

/** For npm run speed: as many as a real list, with a drawing and an overview each. */
const many = (): Title[] => [
  ...few,
  ...Array.from({ length: 340 - few.length }, (_, index): Title => {
    const like = few[index % few.length];
    const drawn = few.filter((title) => title.posterUrl)[index % 12];
    return {
      ...like,
      id: `${like.id}-${index}`,
      title: `${like.title} ${index}`,
      posterUrl: drawn.posterUrl,
      tint: drawn.tint,
      overview: "Made-up words, about as long as what a real film has. ".repeat(6),
      addedAt: -index,
      wants: { you: 1, partner: null },
    };
  }),
];

export const sampleTitles: Title[] = process.env.INTERVAL_SAMPLE_MANY === "1" ? many() : few;

/**
 * What the search box on Add finds until phase 3: the pictured results, then the rest of the
 * sample list.
 */
const pictured: SearchResult[] = [
  { id: "p1", title: "The Menu", kind: "movie", region: "hollywood", genre: "Mystery & thriller", releaseYear: 2022, posterUrl: "/sample/menu.svg", tint: "#111816" },
  { id: "p2", title: "The Meg", kind: "movie", region: "hollywood", genre: "Action", releaseYear: 2018, posterUrl: null, tint: "#1D3A4D" },
  { id: "p3", title: "The Medium", kind: "game", region: null, genre: "Horror", releaseYear: 2021, posterUrl: null, tint: "#4A2A33" },
  { id: "p4", title: "The Mechanic", kind: "movie", region: "hollywood", genre: "Action", releaseYear: 2011, posterUrl: null, tint: "#3A3A2A" },
  { id: "p5", title: "The Messenger", kind: "game", region: null, genre: "Action & adventure", releaseYear: 2018, posterUrl: null, tint: "#1F3F36" },
];

export const sampleResults: SearchResult[] = [
  ...pictured,
  ...seed.flatMap((item, index) => {
    if (item.kind === "unsorted") return [];
    const result = {
      id: `s${index}`,
      title: item.title,
      kind: item.kind as Title["kind"],
      region: item.region as Title["region"],
      genre: item.genre,
      releaseYear: item.release_year ?? null,
    };
    if (pictured.some((other) => other.title === result.title)) return [];
    const known = findOnList(sampleTitles, result);
    return [{ ...result, posterUrl: known?.posterUrl ?? null, tint: known?.tint ?? null }];
  }),
];
