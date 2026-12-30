import "server-only";
import { sampleMode } from "@/lib/sample-mode";

/** Pages for the owner's computer and the browser tests. On the live site they do not exist. */
export const notLive = !process.env.VERCEL && (process.env.NODE_ENV === "development" || sampleMode);
