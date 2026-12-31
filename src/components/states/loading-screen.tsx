"use client";

import { usePathname } from "next/navigation";
import {
  LoadingBrowse, LoadingForm, LoadingGrid, LoadingHome, LoadingRows, LoadingTogether,
} from "./loading";

/** The shapes of the screen that was asked for. */
export function LoadingScreen() {
  const pathname = usePathname();
  if (pathname === "/") return <LoadingHome />;
  if (pathname === "/browse") return <LoadingBrowse />;
  if (pathname === "/all") return <LoadingGrid />;
  if (pathname.startsWith("/add") || pathname.endsWith("/edit")) return <LoadingForm />;
  if (pathname.endsWith("/together")) return <LoadingTogether />;
  return <LoadingRows />;
}
