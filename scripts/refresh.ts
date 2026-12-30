/* Looks up titles that are not out yet, and the oldest details: npm run refresh. The daily job does this too. */
import { refreshTitles } from "../src/lib/daily/refresh.ts";
import { openList } from "./list.ts";

const { due, done, failed } = await refreshTitles(openList(), Date.now());
console.log(`${due} titles were due. Refreshed: ${done}. Failed: ${failed}.`);
if (failed) process.exitCode = 1;
