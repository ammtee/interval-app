import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicPage } from "@/components/public/public-page";
import { LoadingBrowse } from "@/components/states/loading";
import { Message } from "@/components/states/message";
import { loadPublicTitles } from "@/lib/public/load";

export const metadata: Metadata = {
  title: "A shared watchlist, Interval",
  robots: { index: false, follow: false },
};

export default function SharedPage({ params }: PageProps<"/s/[slug]">) {
  return (
    <Suspense fallback={<LoadingBrowse />}>{params.then(({ slug }) => <Shared slug={slug} />)}</Suspense>
  );
}

async function Shared({ slug }: { slug: string }) {
  const titles = await loadPublicTitles(slug);
  if (titles) return <PublicPage titles={titles} />;
  return (
    <Message title="Nothing to see here">
      This link was turned off or replaced, or the list is empty. Ask for a new one.
    </Message>
  );
}
