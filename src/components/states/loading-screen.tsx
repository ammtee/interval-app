"use client";

import { usePathname } from "next/navigation";
import { LoadingBrowse, LoadingHome, LoadingRows } from "./loading";

/** The shapes of the screen that was asked for. */
export function LoadingScreen() {
  const pathname = usePathname();
  if (pathname === "/") return <LoadingHome />;
  if (pathname === "/browse") return <LoadingBrowse />;
  return <LoadingRows />;
}
