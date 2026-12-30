"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** At the very top while there is no connection. Quiet, because browsing still works. */
export function OfflineNote({
  children = "You’re offline. You can look, but not change anything.",
}: {
  children?: ReactNode;
}) {
  return (
    <p
      role="status"
      className="flex min-h-touch items-center justify-center bg-raised-2 px-gutter pt-[env(safe-area-inset-top)] text-center text-14"
    >
      {children}
    </p>
  );
}

/** Above where the bottom bar goes, when something was tapped that could not be done. */
export function Notice({ children, action }: { children: ReactNode; action?: ReactNode }) {
  // On Watch together the words and the button fill the bottom, so it goes beside the cross.
  const atTop = usePathname().endsWith("/together");
  return (
    <div
      className={`pointer-events-none fixed z-30 flex justify-center ${atTop ? "top-[calc(22px+env(safe-area-inset-top))] right-3.5 left-19" : "inset-x-0 bottom-[calc(98px+env(safe-area-inset-bottom))] px-6"}`}
    >
      <div
        role="alert"
        className="pointer-events-auto flex min-h-button w-full max-w-nav-wide items-center justify-between gap-4 rounded-button bg-ink py-2 pr-2 pl-4.5 text-15 text-on-ink"
      >
        <p className="min-w-0">{children}</p>
        {action}
      </div>
    </div>
  );
}
