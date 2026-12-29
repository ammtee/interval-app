"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Partner } from "@/lib/domain/partner";
import type { Title } from "@/lib/domain/title";

type List = {
  titles: Title[];
  partner: Partner;
  /** Adds or takes back the want of the person holding the phone. */
  toggleWant: (id: string) => void;
  setFinished: (id: string, finished: boolean) => void;
  setNote: (id: string, note: string) => void;
  /** True once a page has been opened from inside the app, so Back has somewhere to go. */
  cameFromApp: () => boolean;
};

const ListContext = createContext<List | null>(null);

/** Holds the list in memory. Reloading starts again. Phase 2 puts the database behind it. */
export function ListProvider({
  initialTitles,
  partner,
  children,
}: {
  initialTitles: Title[];
  partner: Partner;
  children: ReactNode;
}) {
  const [titles, setTitles] = useState(initialTitles);
  const pathname = usePathname();
  const pagesOpened = useRef(0);

  useEffect(() => {
    pagesOpened.current += 1;
  }, [pathname]);

  const cameFromApp = useCallback(() => pagesOpened.current > 1, []);

  const actions = useMemo(() => {
    const change = (id: string, update: (title: Title) => Partial<Title>) =>
      setTitles((current) =>
        current.map((title) => (title.id === id ? { ...title, ...update(title) } : title)),
      );
    return {
      toggleWant: (id: string) => {
        const now = Date.now();
        change(id, ({ wants }) => ({
          wants: { ...wants, you: wants.you === null ? now : null },
        }));
      },
      setFinished: (id: string, finished: boolean) =>
        change(id, () => ({ status: finished ? "finished" : "want" })),
      setNote: (id: string, note: string) => change(id, () => ({ note: note.trim() || null })),
    };
  }, []);

  const value = useMemo(
    () => ({ titles, partner, cameFromApp, ...actions }),
    [titles, partner, cameFromApp, actions],
  );
  return <ListContext value={value}>{children}</ListContext>;
}

export function useList(): List {
  const list = use(ListContext);
  if (!list) throw new Error("useList needs a ListProvider above it");
  return list;
}
