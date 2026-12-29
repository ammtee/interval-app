import type { Metadata } from "next";
import { Suspense } from "react";
import { SeasonPage } from "@/components/season/season-page";

export const metadata: Metadata = { title: "Episodes, Interval" };

export default function Page({ params }: PageProps<"/title/[id]/season">) {
  return <Suspense>{params.then(({ id }) => <SeasonPage id={id} />)}</Suspense>;
}
