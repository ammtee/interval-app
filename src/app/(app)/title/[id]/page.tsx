import type { Metadata } from "next";
import { Suspense } from "react";
import { TitlePage } from "@/components/title/title-page";
import { loadTitleName } from "@/lib/list/load-list";
import { sampleMode } from "@/lib/sample-mode";
import { sampleTitles } from "@/lib/sample/titles";

export function generateStaticParams() {
  // Real titles are private, so none is built ahead. Next still wants one address to check.
  return sampleMode ? sampleTitles.map(({ id }) => ({ id })) : [{ id: "none" }];
}

export async function generateMetadata({ params }: PageProps<"/title/[id]">): Promise<Metadata> {
  const { id } = await params;
  const name = sampleMode
    ? sampleTitles.find((item) => item.id === id)?.title
    : await loadTitleName(id);
  return { title: name ? `${name}, Interval` : "Interval" };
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
