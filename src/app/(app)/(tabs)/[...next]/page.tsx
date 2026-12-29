import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { outlineButton } from "@/components/ui/button";

/*
 * Stands in for the screens that phase 1 has still to build, so no link leads nowhere.
 * Remove each entry as its screen arrives, then delete this file.
 */
const next: Record<string, string> = {
  add: "Add a title",
  finished: "Finished",
  tonight: "What fits tonight?",
  search: "Search your list",
  all: "See all",
  together: "Watch together",
  swipe: "Swipe night",
};

export const metadata: Metadata = { title: "Next, Interval" };

export function generateStaticParams() {
  return Object.keys(next).map((name) => ({ next: [name] }));
}

export default function NextPage({ params }: PageProps<"/[...next]">) {
  return (
    <Suspense>
      <NextScreen params={params} />
    </Suspense>
  );
}

async function NextScreen({ params }: Pick<PageProps<"/[...next]">, "params">) {
  const { next: path } = await params;
  const name = path.length === 1 ? next[path[0]] : undefined;
  if (!name) notFound();
  return (
    <main className="flex min-h-svh flex-col items-start justify-center gap-3 px-gutter pb-nav-clear">
      <h1 className="type-display text-32">{name}</h1>
      <p className="text-soft">This screen is not built yet. It comes later in phase 1.</p>
      <Link href="/" className={`mt-3 ${outlineButton}`}>
        Back to Home
      </Link>
    </main>
  );
}
