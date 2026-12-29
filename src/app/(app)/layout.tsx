import { ListProvider } from "@/components/list/list-provider";
import { PosterFlight } from "@/components/motion/poster-flight";
import { samplePartner, sampleTitles } from "@/lib/sample/titles";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <ListProvider initialTitles={sampleTitles} partner={samplePartner}>
      {children}
      <PosterFlight />
    </ListProvider>
  );
}
