import { BottomBar } from "@/components/nav/bottom-bar";

export default function TabsLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      {children}
      <BottomBar />
    </>
  );
}
