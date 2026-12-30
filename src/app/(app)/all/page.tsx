import type { Metadata } from "next";
import { Suspense } from "react";
import { SeeAll } from "@/components/browse/see-all";

export const metadata: Metadata = { title: "See all, Interval" };

export default function SeeAllPage() {
  return (
    <Suspense>
      <SeeAll />
    </Suspense>
  );
}
