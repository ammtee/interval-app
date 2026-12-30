"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useList } from "@/components/list/list-provider";
import { BackIcon, CloseIcon } from "@/components/ui/icons";

/** Goes back to where the reader was, or to the fallback when they landed here directly. */
export function BackLink({
  fallback,
  close = false,
  label = close ? "Close" : "Back",
  className = "",
}: {
  fallback: "/" | "/browse" | "/settings" | `/title/${string}`;
  /** Shown as a cross, on screens that sit on top of another. */
  close?: boolean;
  label?: string;
  className?: string;
}) {
  const router = useRouter();
  const { cameFromApp } = useList();
  return (
    <Link
      href={fallback}
      aria-label={label}
      onClick={(event) => {
        // Going back, rather than to a fresh page, keeps the place in the list.
        if (!cameFromApp()) return;
        event.preventDefault();
        router.back();
      }}
      className={`press flex size-12 shrink-0 items-center justify-center ${className}`}
    >
      {close ? <CloseIcon /> : <BackIcon />}
    </Link>
  );
}
