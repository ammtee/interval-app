// @ts-check
import { readFileSync } from "node:fs";

/*
 * Builds the service worker once Next has finished, so it can list the finished files. Serwist's
 * own setup for Next does not work with cacheComponents.
 * @type {import("@serwist/cli").BuildOptions}
 */
const options = {
  swSrc: "src/sw.ts",
  swDest: "public/sw.js",
  globDirectory: ".",
  globPatterns: [".next/static/**/*.{js,css,woff2}", "public/icons/*-192.png", "public/credits/*"],
  // These have their contents in their names already.
  dontCacheBustURLsMatching: /^\.next\/static\//,
  manifestTransforms: [
    (entries) => ({
      manifest: entries.map((entry) => ({ ...entry, url: entry.url.replace(/^\.next\//, "/_next/").replace(/^public\//, "/") })),
      warnings: [],
    }),
  ],
  // The only page that is ever shown without a connection. It holds nothing private.
  additionalPrecacheEntries: [{ url: "/offline", revision: readFileSync(".next/BUILD_ID", "utf8").trim() }],
};

export default options;
