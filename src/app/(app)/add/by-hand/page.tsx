import type { Metadata } from "next";
import { Suspense } from "react";
import { AddByHand } from "@/components/add/add-by-hand";
import { LoadingForm } from "@/components/states/loading";

export const metadata: Metadata = { title: "Add by hand, Interval" };

export default function AddByHandPage() {
  return (
    <Suspense fallback={<LoadingForm />}>
      <AddByHand />
    </Suspense>
  );
}
