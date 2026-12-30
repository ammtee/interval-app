import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // TMDB and IGDB keep their pictures ready in set sizes.
  images: { loader: "custom", loaderFile: "./src/lib/art/loader.ts" },
  // Lets a phone on the home Wi-Fi open the development server.
  allowedDevOrigins: ["192.168.*.*"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
