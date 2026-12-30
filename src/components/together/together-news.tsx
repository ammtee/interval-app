"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useList } from "@/components/list/list-provider";
import { partnerWords } from "@/lib/domain/partner";

/** Says that the other person opened Watch together, wherever in the app you are. */
export function TogetherNews() {
  const { together, titles, partner, tell } = useList();
  const { others } = together;
  const pathname = usePathname();
  const told = useRef(new Set<string>());

  useEffect(() => {
    for (const { visit, title: id } of others) {
      if (told.current.has(visit)) continue;
      const title = titles.find((item) => item.id === id);
      // One they added a moment ago may still be on its way.
      if (!title) continue;
      told.current.add(visit);
      const href = `/title/${id}/together`;
      if (pathname === href) continue;
      const { subject, wants } = partnerWords(partner);
      tell(`${subject} ${wants} to watch ${title.title}.`, { link: { href, text: "Join" } });
    }
  }, [others, titles, partner, pathname, tell]);

  return null;
}
