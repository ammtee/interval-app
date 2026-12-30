/* Puts today's IMDb ratings on the titles we have: npm run ratings. The daily job does this too. */
import { updateRatings } from "../src/lib/daily/ratings.ts";
import { openList } from "./list.ts";

const { titles, rated, done, failed } = await updateRatings(openList());
console.log(`${titles} titles have an IMDb number. Rated: ${rated}. Updated: ${done}. Failed: ${failed}.`);
if (failed) process.exitCode = 1;
