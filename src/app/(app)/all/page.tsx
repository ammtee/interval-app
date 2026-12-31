import type { Metadata } from "next";
import { Suspense } from "react";
import { SeeAll } from "@/components/browse/see-all";
import { LoadingGrid } from "@/components/states/loading";

export const metadata: Metadata = { title: "See all, Interval" };

export default function SeeAllPage() {
  return (
    <Suspense fallback={<LoadingGrid />}>
      <SeeAll />
    </Suspense>
  );
}
