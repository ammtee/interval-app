import { z } from "zod";
import { genresFor, moods, mostMoods } from "./categories";
import type { Change } from "./change";
import { parseFoundKey } from "./found";
import type { Title } from "./title";

const allGenres = [...genresFor("movie"), ...genresFor("game")];

/** What a person decides about a title, within the limits the database also holds. */
const details = z.strictObject({
  title: z.string().trim().min(1).max(200),
  kind: z.enum(["movie", "series", "game"]),
  region: z.enum(["hollywood", "bollywood", "anime", "international"]).nullable(),
  genre: z.string().refine((genre) => allGenres.includes(genre)),
  releaseYear: z.number().int().min(1880).max(2200).nullable(),
  moods: z.array(z.enum(moods)).max(mostMoods),
  moodsSuggested: z.boolean(),
});

const about = { id: z.uuid() };

/** What /api/list accepts. */
export const saveRequest = z.discriminatedUnion("type", [
  z.strictObject({ ...about, type: z.literal("add"), from: z.string().refine((key) => parseFoundKey(key) !== null) }),
  z.strictObject({ ...about, type: z.literal("add-by-hand"), details }),
  z.strictObject({ ...about, type: z.literal("edit"), details: details.partial() }),
  z.strictObject({ ...about, type: z.literal("want"), wanted: z.boolean() }),
  z.strictObject({ ...about, type: z.literal("finish"), finished: z.boolean() }),
  z.strictObject({ ...about, type: z.literal("note"), note: z.string().trim().min(1).max(500).nullable() }),
  z.strictObject({
    ...about,
    type: z.literal("progress"),
    step: z.enum(["together", "both", "me"]),
    season: z.number().int().min(1).max(200),
    episode: z.number().int().min(0).max(2000),
  }),
  z.strictObject({ ...about, type: z.literal("remove") }),
  z.strictObject({ ...about, type: z.literal("restore") }),
]);
export type SaveRequest = z.infer<typeof saveRequest>;

/** What it answers: 200, or 409 when the title is already on the list. */
export type SaveReply = {
  /** The title as it now is in the database. Only after adding, and when it was there already. */
  title?: Title;
  /** The title was added, but not your want. */
  unwanted?: true;
};

/** Only what the server needs. It looks the rest up itself. */
export function toRequest(change: Change): SaveRequest {
  const { id } = change;
  switch (change.type) {
    case "add": {
      const { title, kind, region, genre, releaseYear, moods, moodsSuggested, sourceKey } = change.title;
      if (sourceKey !== null) return { type: "add", id, from: sourceKey };
      return { type: "add-by-hand", id, details: { title, kind, region, genre, releaseYear, moods, moodsSuggested } };
    }
    case "want":
      return { type: "want", id, wanted: change.wanted };
    case "finish":
      return { type: "finish", id, finished: change.finished };
    default:
      return change;
  }
}
