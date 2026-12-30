import type { Metadata } from "next";
import Link from "next/link";
import { drafts } from "@/components/drafts/screens";

export const metadata: Metadata = { title: "For review, Interval", robots: { index: false } };

/** The owner's list of designs to look at. Delete this folder before launch. */
export default function ReviewPage() {
  return (
    <main className="narrow-page px-gutter py-10">
      <h1 className="type-display text-32">For you to look at</h1>
      <p className="mt-2 text-soft">
        Designs only. Buttons do nothing yet, except where it says “Working now”.
      </p>
      <ul className="mt-6">
        {Object.entries(drafts).map(([slug, { name, phase }]) => (
          <li key={slug} className="border-t border-line">
            <Link
              href={`/review/${slug}`}
              className="flex min-h-13 items-center justify-between gap-4 text-16 font-semibold"
            >
              {name}
              <span className="text-right text-14 font-normal text-soft">{phase}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
