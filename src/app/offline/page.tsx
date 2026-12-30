import type { Metadata } from "next";
import { OfflineApp } from "@/components/offline/offline-app";

export const metadata: Metadata = { title: "Interval", robots: { index: false } };

/** Built ahead and saved on the device. See src/sw.ts. */
export default function OfflinePage() {
  return <OfflineApp />;
}
