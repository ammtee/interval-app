import { useMemo, useState } from "react";
import type { Here } from "@/lib/domain/here";

/** What the live connection says about Watch together, wherever in the app you are. */
export function useTogether() {
  const [others, setOthers] = useState<Here[]>([]);
  const [changes, setChanges] = useState(0);
  const [leftVisit, setLeftVisit] = useState<string | null>(null);
  const heard = useMemo(
    () => ({
      onTogether: () => setChanges((count) => count + 1),
      onHere: setOthers,
      onLeft: setLeftVisit,
    }),
    [],
  );
  return { others, changes, leftVisit, heard };
}

export type TogetherLink = {
  /** The other person's open Watch together screens. */
  others: Here[];
  /** Goes up whenever the session may have changed. */
  changes: number;
  /** The last screen they closed themselves, rather than losing the connection. */
  leftVisit: string | null;
  say: (visit: string, now: Here | null) => void;
  tellTogether: () => void;
};
