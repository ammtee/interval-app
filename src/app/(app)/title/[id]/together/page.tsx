import type { Metadata } from "next";
import { Suspense } from "react";
import { Together } from "@/components/together/together";
import { LoadingTogether } from "@/components/states/loading";

export const metadata: Metadata = { title: "Watch together, Interval" };

export default function Page({ params }: PageProps<"/title/[id]/together">) {
  return <Suspense fallback={<LoadingTogether />}>{params.then(({ id }) => <Together id={id} />)}</Suspense>;
}
