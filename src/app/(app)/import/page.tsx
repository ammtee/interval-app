import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ImportReview } from "@/components/import/import-review";
import { LoadingRows } from "@/components/states/loading";
import { Message } from "@/components/states/message";
import { choiceFrom, type Doubt } from "@/lib/domain/review";
import { importOpen, readKept, readMatches } from "@/lib/import/files";
import { sampleMode } from "@/lib/sample-mode";
import { sampleDoubts } from "@/lib/sample/doubts";

export const metadata: Metadata = { title: "Are these right?, Interval", robots: { index: false } };

export default function ImportPage() {
  if (!importOpen) notFound();
  if (sampleMode) return <ImportReview doubts={sampleDoubts} sure={299} answers={{}} />;
  return (
    <Suspense fallback={<LoadingRows />}>
      <RealReview />
    </Suspense>
  );
}

async function RealReview() {
  await connection();
  const [matches, { answers }] = await Promise.all([readMatches(), readKept()]);
  if (!matches) {
    return <Message title="Nothing to review yet">The titles have not been looked up. Run npm run import first.</Message>;
  }
  const doubts = matches.filter((match) => !match.sure).map(({ index, seed, reasons, candidates }): Doubt => {
    const kind = seed.kind === "series" ? "season" : seed.kind;
    return {
      index,
      title: seed.title,
      facts: seed.kind === "unsorted" ? null : [seed.release_year, kind].filter(Boolean).join(", "),
      check: seed.check ?? null,
      reasons,
      choices: candidates.map(choiceFrom),
    };
  });
  return <ImportReview doubts={doubts} sure={matches.length - doubts.length} answers={answers} />;
}
