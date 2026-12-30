/**
 * Runs the app on the sample titles, without signing in and without ever reaching Supabase. For
 * the browser tests and for comparing screens: npm run dev:sample.
 */
export const sampleMode = process.env.INTERVAL_SAMPLE === "1";

if (sampleMode && process.env.VERCEL) {
  throw new Error("INTERVAL_SAMPLE is for tests on this computer. Remove it from Vercel.");
}
