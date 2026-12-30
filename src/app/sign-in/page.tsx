import type { Metadata } from "next";
import { Suspense } from "react";
import { Forget } from "@/components/offline/forget";
import { SignIn, SignInNote } from "@/components/sign-in/sign-in";

export const metadata: Metadata = { title: "Sign in, Interval" };

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <SignIn>
      <Forget />
      <Suspense fallback={<SignInNote />}>
        {searchParams.then(({ problem }) => (
          <SignInNote problem={problem !== undefined} />
        ))}
      </Suspense>
    </SignIn>
  );
}
