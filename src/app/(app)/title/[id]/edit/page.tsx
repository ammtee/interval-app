import type { Metadata } from "next";
import { Suspense } from "react";
import { EditTitle } from "@/components/add/edit-title";
import { LoadingForm } from "@/components/states/loading";

export const metadata: Metadata = { title: "Change details, Interval" };

export default function EditPage({ params }: PageProps<"/title/[id]/edit">) {
  return <Suspense fallback={<LoadingForm />}>{params.then(({ id }) => <EditTitle id={id} />)}</Suspense>;
}
