"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useList } from "@/components/list/list-provider";

/** Tells of a new pile or a match, wherever in the app you are. Swipe night shows matches itself. */
export function SwipeNews() {
  const { swipe, titles, tell } = useList();
  const { arrivals, unseen, round } = swipe;
  const swiping = usePathname() === "/swipe";
  const told = useRef(new Set<string>());
  const heard = useRef(arrivals);

  useEffect(() => {
    if (arrivals === heard.current) return;
    heard.current = arrivals;
    if (swiping) tell("A new pile was started, so this is the one you are both in.");
    else tell("A pile is ready for swipe night.", { link: { href: "/swipe", text: "Swipe" } });
  }, [arrivals, swiping, tell]);

  const name = titles.find((title) => title.id === unseen)?.title;
  const key = `${round?.id} ${unseen}`;
  useEffect(() => {
    if (!name || swiping || told.current.has(key)) return;
    told.current.add(key);
    tell(`You both said yes to ${name}.`, { link: { href: "/swipe", text: "See it" } });
  }, [name, key, swiping, tell]);

  return null;
}
