import type { Metadata } from "next";
import { Suspense } from "react";
import { EditTitle } from "@/components/add/edit-title";

export const metadata: Metadata = { title: "Change details, Interval" };

export default function EditPage({ params }: PageProps<"/title/[id]/edit">) {
  return <Suspense>{params.then(({ id }) => <EditTitle id={id} />)}</Suspense>;
}
