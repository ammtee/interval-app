import type { Metadata } from "next";
import { Settings } from "@/components/settings/settings";
import { sampleMode } from "@/lib/sample-mode";

export const metadata: Metadata = { title: "Settings, Interval" };

export default function SettingsPage() {
  return <Settings account={!sampleMode} />;
}
