"use client";

import { useId, type ReactNode } from "react";
import { useList } from "@/components/list/list-provider";

/*
 * Stands in for the other phone until live updates arrive, so both sides can be tried on one.
 * It is not part of the design. Delete this folder and its uses when the real partner arrives.
 */
export function PretendPartner({ children }: { children: ReactNode }) {
  const { partner } = useList();
  const panel = useId();
  return (
    <>
      <button
        type="button"
        data-pretend
        popoverTarget={panel}
        className="press flex h-touch items-center rounded-button border border-dashed border-soft bg-ground px-3 text-13 font-medium text-soft"
      >
        Test
      </button>
      <div
        id={panel}
        popover="auto"
        className="fixed inset-x-gutter top-20 bottom-auto m-0 mx-auto w-auto max-w-105 rounded-card border border-dashed border-soft bg-raised-2 p-gutter text-ink"
      >
        <p className="text-16 font-semibold">Pretend partner ({partner.label})</p>
        <p className="mt-1 mb-4 text-14 text-soft">
          Only for trying this on one phone. You are both people here.
        </p>
        <div className="flex flex-col gap-2.5">{children}</div>
      </div>
    </>
  );
}

export function PretendButton({
  children,
  onClick,
  chosen,
}: {
  children: ReactNode;
  onClick: () => void;
  chosen?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={chosen}
      className="press min-h-12 rounded-button border border-outline px-4 text-15 font-medium aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-on-ink"
    >
      {children}
    </button>
  );
}
