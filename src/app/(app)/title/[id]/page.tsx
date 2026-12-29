import type { Metadata } from "next";
import { TitlePage } from "@/components/title/title-page";
import { sampleTitles } from "@/lib/sample/titles";

export function generateStaticParams() {
  return sampleTitles.map(({ id }) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<"/title/[id]">): Promise<Metadata> {
  const { id } = await params;
  const title = sampleTitles.find((item) => item.id === id);
  return { title: `${title?.title ?? "Title not found"}, Interval` };
}

export default async function Page({ params }: PageProps<"/title/[id]">) {
  const { id } = await params;
  return <TitlePage id={id} />;
}
