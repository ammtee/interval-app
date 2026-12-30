import { existsSync } from "node:fs";
import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const hasFont = existsSync("public/fonts/coolvetica.woff2");
const pictures = "https://image.tmdb.org https://images.igdb.com";

/*
 * What a page may load, and where it may send anything. Inline scripts have to stay allowed: Next
 * puts them in pages it builds ahead, where a one-time code (a nonce) cannot be added. Scripts from
 * any other site are refused, and the app never puts raw HTML in a page.
 */
const policy = {
  "default-src": "'self'",
  "script-src": `'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src": "'self' 'unsafe-inline'",
  "img-src": `'self' data: blob: ${pictures}`,
  "font-src": "'self'",
  // Pictures too, because the service worker fetches them itself.
  "connect-src": `'self' ${supabase} ${supabase.replace(/^http/, "ws")} ${pictures}${dev ? " ws:" : ""}`,
  "worker-src": "'self'",
  "manifest-src": "'self'",
  "object-src": "'none'",
  "base-uri": "'none'",
  // Signing in is a form that is sent on to Supabase, and from there to Google.
  "form-action": `'self' ${supabase} https://accounts.google.com`,
  "frame-ancestors": "'none'",
};
const contentSecurityPolicy = Object.entries(policy).map(([name, value]) => `${name} ${value.replace(/ +/g, " ").trim()}`).join("; ");

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // TMDB and IGDB keep their pictures ready in set sizes.
  images: { loader: "custom", loaderFile: "./src/lib/art/loader.ts" },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          // Phase 9 needs the microphone back.
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      {
        // A phone always asks whether there is a new version of this.
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache" }],
      },
      {
        // The friends' address is the key to the page, so it is never passed on or indexed.
        source: "/s/:path*",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
  // Lets a phone on the home Wi-Fi open the development server.
  allowedDevOrigins: ["192.168.*.*"],
  turbopack: {
    // The font may not be passed on, so a copy of this project without it uses the next one in line.
    resolveAlias: hasFont ? {} : { "@/app/coolvetica": "./src/app/without-coolvetica.ts" },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
