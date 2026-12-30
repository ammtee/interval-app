import type { Metadata } from "next";
import { Suspense } from "react";
import { Add } from "@/components/add/add";
import { sampleResults } from "@/lib/sample/titles";

export const metadata: Metadata = { title: "Add a title, Interval" };

export default function AddPage() {
  return (
    <Suspense>
      <Add catalogue={sampleResults} />
    </Suspense>
  );
}
