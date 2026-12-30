/// <reference lib="webworker" />
import { CacheFirst, CacheableResponsePlugin, ExpirationPlugin, Serwist, type PrecacheEntry } from "serwist";
import { artHosts, kept, keptSize, savedListKey } from "./lib/offline/names.ts";
import type { PushMessage } from "./lib/push/message.ts";
import { inTheApp } from "./lib/offline/screens.ts";

declare const self: ServiceWorkerGlobalScope & { __SW_MANIFEST: (PrecacheEntry | string)[] | undefined };

/* Pages and replies from our own server are never saved here, because they hold the list. The app
   saves one copy of it (lib/offline/saved-list.ts), and /offline shows that. */

const slowMs = 5000;

const pictures = new CacheFirst({
  cacheName: kept.seen,
  // Asked for openly, because a browser counts a picture it cannot look into as several megabytes.
  fetchOptions: { mode: "cors", credentials: "omit" },
  plugins: [
    new CacheableResponsePlugin({ statuses: [200] }),
    new ExpirationPlugin({ maxEntries: 300, maxAgeSeconds: 150 * 24 * 60 * 60, purgeOnQuotaError: true }),
  ],
});

const serwist: Serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  // A new version waits until the app is closed, so an open screen never loses its files.
  skipWaiting: false,
  clientsClaim: true,
  runtimeCaching: [
    {
      matcher: ({ request, url, sameOrigin }) => sameOrigin && request.mode === "navigate" && inTheApp(url.pathname),
      handler: async ({ request }): Promise<Response> => {
        const page = fetch(request);
        const reached = await Promise.race([
          page.then(() => "yes", () => "no"),
          new Promise<"slow">((resolve) => setTimeout(() => resolve("slow"), slowMs)),
        ]);
        if (reached === "yes") return page;
        // Slow, with nothing saved to show instead, is still worth waiting for.
        if (reached === "slow" && !(await caches.match(savedListKey, { cacheName: kept.list }))) return page;
        return (await serwist.matchPrecache("/offline")) ?? page;
      },
    },
    {
      matcher: ({ request, url }) => request.destination === "image" && artHosts.includes(url.hostname),
      handler: async (options) => {
        try {
          return await pictures.handle(options);
        } catch {
          const small = await caches.match(keptSize(options.request.url), { cacheName: kept.posters });
          return small ?? Response.error();
        }
      },
    },
  ],
});

serwist.addEventListeners();

self.addEventListener("push", (event) => {
  const { title, body, picture, path, tag }: PushMessage = event.data!.json();
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      tag,
      // Android shows this on the right, and the badge on the left, as in the design.
      icon: picture ?? "/icons/icon-192.png",
      badge: "/icons/icon-monochrome-512.png",
      data: { path },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const { href, origin } = new URL(event.notification.data?.path ?? "/", self.location.origin);
  if (origin !== self.location.origin) return;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window" });
      const app = windows.find(({ url }) => inTheApp(new URL(url).pathname));
      try {
        if (app) return void (await (await app.focus()).navigate(href));
      } catch {
        // The browser would not move that window, so a new one is opened.
      }
      await self.clients.openWindow(href);
    })(),
  );
});
