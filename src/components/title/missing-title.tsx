import Link from "next/link";
import { mainButton } from "@/components/ui/button";

export function MissingTitle() {
  return (
    <main className="flex min-h-svh flex-col items-start justify-center gap-3 px-gutter">
      <h1 className="type-display text-32">This title is not on your list</h1>
      <p className="text-soft">It may have been removed.</p>
      <Link href="/browse" className={`mt-3 px-5 ${mainButton}`}>
        Browse your list
      </Link>
    </main>
  );
}
