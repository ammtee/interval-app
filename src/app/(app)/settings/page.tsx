import type { Metadata } from "next";
import { Suspense } from "react";
import { Settings } from "@/components/settings/settings";
import { SharingSections, SharingWaiting } from "@/components/settings/sharing";
import { loadSharing } from "@/lib/list/sharing";
import { sampleMode } from "@/lib/sample-mode";

export const metadata: Metadata = { title: "Settings, Interval" };

export default function SettingsPage() {
  return (
    <Settings account={!sampleMode} pushKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""}>
      {sampleMode ? (
        <SharingSections sharing={{ inviteUntil: null, slug: null }} />
      ) : (
        <Suspense fallback={<SharingWaiting />}>
          <Sharing />
        </Suspense>
      )}
    </Settings>
  );
}

async function Sharing() {
  const sharing = await loadSharing();
  return sharing && <SharingSections sharing={sharing} />;
}
