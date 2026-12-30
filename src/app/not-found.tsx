import type { Metadata } from "next";
import Link from "next/link";
import { Message } from "@/components/states/message";
import { mainButton } from "@/components/ui/button";

export const metadata: Metadata = { title: "Not found, Interval" };

export default function NotFound() {
  return (
    <Message
      title="Nothing at this address"
      action={
        <Link href="/" className={`${mainButton} px-5`}>
          Go to Home
        </Link>
      }
    >
      The link may be old, or typed wrong.
    </Message>
  );
}
