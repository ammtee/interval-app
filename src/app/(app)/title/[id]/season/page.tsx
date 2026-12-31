import type { Metadata } from "next";
import { Suspense } from "react";
import { SeasonPage } from "@/components/season/season-page";
import { LoadingRows } from "@/components/states/loading";

export const metadata: Metadata = { title: "Episodes, Interval" };

export default function Page({ params }: PageProps<"/title/[id]/season">) {
  return <Suspense fallback={<LoadingRows />}>{params.then(({ id }) => <SeasonPage id={id} />)}</Suspense>;
}
