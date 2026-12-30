"use client";

import { useEffect } from "react";
import { keepPosters } from "@/lib/offline/keep-posters";
import { saveList, type SavedList } from "@/lib/offline/saved-list";

const pauseMs = 1000;
/** Long enough for the screen itself to have its pictures first. */
const postersMs = 5000;

/** Keeps a copy of the list on this device, for when there is no connection. */
export function Keep({ id, titles, partner, joined, owner }: SavedList) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    const timer = setTimeout(() => void saveList({ id, titles, partner, joined, owner }).catch(() => {}), pauseMs);
    return () => clearTimeout(timer);
  }, [id, titles, partner, joined, owner]);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    const stop = new AbortController();
    const timer = setTimeout(() => void keepPosters(titles, stop.signal).catch(() => {}), postersMs);
    return () => {
      clearTimeout(timer);
      stop.abort();
    };
  }, [titles]);
  return null;
}
