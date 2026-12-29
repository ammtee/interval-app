import type { Metadata } from "next";
import { Suspense } from "react";
import { TitlePage } from "@/components/title/title-page";
import { sampleTitles } from "@/lib/sample/titles";

export function generateStaticParams() {
  return sampleTitles.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/title/[id]">): Promise<Metadata> {
  const { id } = await params;
  const title = sampleTitles.find((item) => item.id === id);
  return { title: `${title?.title ?? "Title not found"}, Interval` };
}

export default function Page({ params }: PageProps<"/title/[id]">) {
  return (
    <Suspense fallback={<LoadingTitle />}>
      {params.then(({ id }) => (
        <TitlePage id={id} />
      ))}
    </Suspense>
  );
}

/** The shape of the page, with nothing moving, for the moment before the title is known. */
function LoadingTitle() {
  return (
    <main aria-busy="true" className="min-h-svh">
      <p className="sr-only">Loading</p>
      <div className="h-130 bg-linear-to-b from-raised-2 from-60% to-ground" />
    </main>
  );
}
