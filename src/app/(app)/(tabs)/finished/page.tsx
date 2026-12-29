import type { Metadata } from "next";
import { Finished } from "@/components/finished/finished";

export const metadata: Metadata = { title: "Finished, Interval" };

export default function FinishedPage() {
  return <Finished />;
}
