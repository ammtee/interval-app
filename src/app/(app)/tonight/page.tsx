import type { Metadata } from "next";
import { Suspense } from "react";
import { Tonight } from "@/components/tonight/tonight";
import { LoadingRows } from "@/components/states/loading";

export const metadata: Metadata = { title: "What fits tonight, Interval" };

export default function TonightPage() {
  return (
    <Suspense fallback={<LoadingRows />}>
      <Tonight />
    </Suspense>
  );
}
