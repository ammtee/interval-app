import type { Metadata } from "next";
import { SearchList } from "@/components/search/search-list";

export const metadata: Metadata = { title: "Search your list, Interval" };

export default function SearchPage() {
  return <SearchList />;
}
