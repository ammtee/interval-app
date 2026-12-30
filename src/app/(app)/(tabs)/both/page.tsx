import type { Metadata } from "next";
import { Both } from "@/components/both/both";

export const metadata: Metadata = { title: "You both want, Interval" };

export default function BothPage() {
  return <Both />;
}
