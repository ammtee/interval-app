"use client";

import Link from "next/link";
import { useActionState, useSyncExternalStore } from "react";
import { Welcome } from "@/components/sign-in/welcome";
import { Message } from "@/components/states/message";
import { mainButton } from "@/components/ui/button";
import { TwoBars } from "@/components/ui/two-bars";
import type { InviteProblem } from "@/lib/invite/accept";
import { join } from "@/lib/invite/actions";

const never = () => () => {};

/** The part after the # stays in the browser, so an invite is never written in a server's log. */
const token = () => window.location.hash.slice(1) || null;

const problems: Record<InviteProblem, { title: string; text: string; retry?: string }> = {
  ended: {
    title: "This invite has ended",
    text: "It was already used, or it is more than 7 days old. Ask for a new one.",
  },
  full: {
    title: "This list already has two people",
    text: "A list is for two, so nobody else can join it.",
  },
  "has-list": {
    title: "You already have a list",
    text: "Each person can be on one list. To join this one, sign out and use another Google address.",
  },
  address: {
    title: "That address was not invited",
    text: "This list only knows two Google addresses. Choose the one the invite was meant for, or ask for yours to be added.",
    retry: "Choose another address",
  },
  google: {
    title: "Google did not sign you in",
    text: "Nothing was changed, and your invite still works.",
    retry: "Try again",
  },
  failed: {
    title: "That did not work",
    text: "Something went wrong on our side. Your invite still works.",
    retry: "Try again",
  },
};

/** Read here, not on the server: a form that is replaced as the page loads loses an early tap. */
const useProblem = () =>
  useSyncExternalStore(
    never,
    () => {
      const problem = new URLSearchParams(window.location.search).get("problem");
      return problem && Object.hasOwn(problems, problem) ? (problem as InviteProblem) : null;
    },
    () => null,
  );

export function Invite() {
  const problem = useProblem();
  const [answer, act, pending] = useActionState<InviteProblem | null>(
    () => join(token()).catch(offline),
    null,
  );
  const found = answer ?? problem;

  if (found) {
    const { title, text, retry } = problems[found];
    return (
      <Message
        title={title}
        action={
          retry ? (
            <form action={act}>
              <button type="submit" aria-disabled={pending} className={`${mainButton} px-5`}>
                {pending ? "One moment" : retry}
              </button>
            </form>
          ) : (
            found === "has-list" && (
              <Link href="/" className={`${mainButton} px-5`}>
                Open your list
              </Link>
            )
          )
        }
      >
        {text}
      </Message>
    );
  }
  return (
    <Welcome>
      <TwoBars you={false} partner label="" className="h-16.5 w-13.5" />
      <h1 className="type-display mt-4 text-46">Share a list for two</h1>
      <p className="mt-3 max-w-80 text-16 text-on-tint">
        You were asked to share a watchlist. You will both add to it, and see what you both want.
      </p>
      <form action={act} className="mt-8">
        <button type="submit" aria-disabled={pending} className={`${mainButton} w-full`}>
          {pending ? "Opening Google" : "Join with Google"}
        </button>
      </form>
      <p className="mt-4 text-14 text-soft">This link works once, for 7 days.</p>
    </Welcome>
  );
}

/** Going on to Google also arrives as an error, which Next handles. Only a lost connection is ours. */
function offline(error: unknown): InviteProblem {
  if (error instanceof TypeError) return "failed";
  throw error;
}
