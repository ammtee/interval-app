"use client";

import { useEffect } from "react";
import { useList } from "./list-provider";

const staysMs = 8000;

/** After a title is removed: says so, and offers to put it back for a while. */
export function Removed() {
  const { removed, undoRemove, forgetRemoved, titlesSave } = useList();
  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(forgetRemoved, staysMs);
    return () => clearTimeout(timer);
  }, [removed, forgetRemoved]);

  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(98px+env(safe-area-inset-bottom))] z-30 flex justify-center px-6"
    >
      {removed && (
        <div className="pointer-events-auto flex min-h-button w-full max-w-nav-wide items-center justify-between gap-4 rounded-button bg-ink pr-2 pl-4.5 text-on-ink">
          <p className="min-w-0 truncate text-15">{removed.title} removed{titlesSave ? "" : ", until you reload"}</p>
          <button
            type="button"
            onClick={undoRemove}
            className="press min-h-touch shrink-0 px-3 text-15 font-semibold"
          >
            Undo
          </button>
        </div>
      )}
    </div>
  );
}
