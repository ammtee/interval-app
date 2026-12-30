"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Notice, OfflineNote } from "@/components/states/offline-note";
import { useList } from "./list-provider";
import { useOnline } from "./use-online";

const staysMs = 6000;
/** Longer when there is something to tap. */
const staysWithActionMs = 12_000;
const action = "press flex min-h-touch shrink-0 items-center px-3 text-15 font-semibold";

/** Says so when something was not saved. Waits while a removed title can still be put back. */
export function Notes() {
  const { note, forgetNote, removed } = useList();
  const shown = removed ? null : note;
  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(forgetNote, shown.retry || shown.signIn || shown.link ? staysWithActionMs : staysMs);
    return () => clearTimeout(timer);
  }, [shown, forgetNote]);
  if (!shown) return null;

  const { key, text, retry, signIn, link } = shown;
  return (
    <Notice
      key={key}
      action={
        retry ? (
          <button
            type="button"
            className={action}
            onClick={() => {
              forgetNote();
              retry();
            }}
          >
            Try again
          </button>
        ) : (
          (signIn || link) && (
            <Link href={link?.href ?? "/sign-in"} onClick={forgetNote} className={action}>
              {link?.text ?? "Sign in"}
            </Link>
          )
        )
      }
    >
      {text}
    </Notice>
  );
}

/** Across the top for as long as there is no connection, or the server has not answered. */
export function Offline() {
  const { fromDevice } = useList();
  const online = useOnline();
  if (!online) return <OfflineNote />;
  return fromDevice ? <OfflineNote>The connection is slow. This is your list as you last saw it.</OfflineNote> : null;
}
