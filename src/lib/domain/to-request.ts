import type { Change } from "./change";
import type { SaveRequest } from "./save-request";

/* Runs in the browser, so it takes only types from save-request, which would bring Zod along. */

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
