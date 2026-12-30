import type { Metadata } from "next";
import { Invite } from "@/components/invite/invite";

export const metadata: Metadata = { title: "Share a list, Interval", robots: { index: false } };

export default function InvitePage() {
  return <Invite />;
}
