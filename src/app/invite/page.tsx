import type { Metadata } from "next";
import { Suspense } from "react";
import { Invite } from "@/components/invite/invite";
import { inviteProblems } from "@/lib/invite/accept";

export const metadata: Metadata = { title: "Share a list, Interval", robots: { index: false } };

export default function InvitePage({ searchParams }: PageProps<"/invite">) {
  return (
    <Suspense fallback={<Invite />}>
      {searchParams.then(({ problem }) => (
        <Invite problem={inviteProblems.find((known) => known === problem) ?? null} />
      ))}
    </Suspense>
  );
}
