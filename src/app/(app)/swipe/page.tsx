import type { Metadata } from "next";
import { SwipeNight } from "@/components/swipe/swipe-night";

export const metadata: Metadata = { title: "Swipe night, Interval" };

export default function SwipePage() {
  return <SwipeNight />;
}
