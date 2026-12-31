import type { Metadata } from "next";
import { Suspense } from "react";
import { Add } from "@/components/add/add";
import { LoadingForm } from "@/components/states/loading";

export const metadata: Metadata = { title: "Add a title, Interval" };

export default function AddPage() {
  return (
    <Suspense fallback={<LoadingForm />}>
      <Add />
    </Suspense>
  );
}
