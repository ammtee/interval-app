import type { Metadata } from "next";
import { Credits } from "@/components/credits/credits-page";

export const metadata: Metadata = { title: "Credits, Interval" };

export default function CreditsPage() {
  return <Credits />;
}
