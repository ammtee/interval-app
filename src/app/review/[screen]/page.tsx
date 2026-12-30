import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { drafts } from "@/components/drafts/screens";
import { notLive } from "@/lib/not-live";

export const metadata: Metadata = { title: "For review, Interval", robots: { index: false } };

export function generateStaticParams() {
  return Object.keys(drafts).map((screen) => ({ screen }));
}

export default function DraftPage({ params }: PageProps<"/review/[screen]">) {
  if (!notLive) notFound();
  return (
    <Suspense>
      {params.then(({ screen }) => (Object.hasOwn(drafts, screen) ? drafts[screen].screen : notFound()))}
    </Suspense>
  );
}
