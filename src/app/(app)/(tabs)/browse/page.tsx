import type { Metadata } from "next";
import { Browse } from "@/components/browse/browse";

export const metadata: Metadata = { title: "Browse, Interval" };

export default function BrowsePage() {
  return <Browse />;
}
