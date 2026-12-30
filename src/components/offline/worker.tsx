"use client";

import { useEffect } from "react";

/** Starts the service worker. Only inside the signed-in app, so friends never have one. */
export function Worker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {
      // The app works without it, only not offline.
    });
  }, []);
  return null;
}
