"use client";

import { useState, useTransition } from "react";
import { useList } from "@/components/list/list-provider";
import { mainButton, outlineButton, quietButton } from "@/components/ui/button";
import type { Sharing } from "@/lib/list/sharing";
import { cancelInvite, sendInvite, setFriendsLink } from "@/lib/list/sharing-actions";
import { Section, Toggle } from "./parts";

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "Asia/Riyadh" });
const failed = "That did not work, and nothing was changed. Try again.";

/** Only the owner has these. */
export function SharingSections({ sharing }: { sharing: Sharing }) {
  const { joined } = useList();
  return (
    <>
      {!joined && <InviteSection until={sharing.inviteUntil} />}
      <FriendsSection slug={sharing.slug} />
    </>
  );
}

/** The same two headings, for the moment before it is known what is shared. */
export function SharingWaiting() {
  const { joined, owner } = useList();
  if (!owner) return null;
  return (
    <div aria-hidden="true">
      {!joined && <Section title="Invite"><div className="h-32" /></Section>}
      <Section title="Friends"><div className="h-12" /></Section>
    </div>
  );
}

/** Puts a link on the clipboard. False where the browser does not allow it. */
async function copy(link: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(link);
    return true;
  } catch {
    return false;
  }
}

function InviteSection({ until: initial }: { until: number | null }) {
  const { canChange } = useList();
  const [until, setUntil] = useState(initial);
  const [said, setSaid] = useState("");
  const [link, setLink] = useState<string | null>(null);
  const [busy, start] = useTransition();

  const send = () => {
    if (busy || !canChange()) return;
    start(async () => {
      setSaid("");
      const invite = await sendInvite().catch(() => null);
      if (!invite) return setSaid(failed);
      setUntil(invite.until);
      const url = `${window.location.origin}/invite#${invite.token}`;
      if ("share" in navigator) {
        try {
          return await navigator.share({ title: "Interval", text: "Share a watchlist with me", url });
        } catch (error) {
          // Closed without choosing anybody. The invite waits.
          if ((error as Error).name === "AbortError") return;
        }
      }
      if (await copy(url)) setSaid("The link is copied. Paste it in a message.");
      else setLink(url);
    });
  };
  const cancel = () => {
    if (busy || !canChange()) return;
    start(async () => {
      if (!(await cancelInvite().catch(() => false))) return setSaid(failed);
      setUntil(null);
      setLink(null);
      setSaid("That link no longer works.");
    });
  };

  return (
    <Section title="Invite">
      <p className="text-soft">
        {until === null
          ? "Nobody shares this list with you yet. The link works once, for 7 days."
          : `Your invite is waiting. It works once, until ${day.format(until)}.`}
      </p>
      <button type="button" aria-disabled={busy} onClick={send} className={`${mainButton} mt-4 w-full`}>
        {until === null ? "Send the invite" : "Send it again"}
      </button>
      {until !== null && (
        <button type="button" aria-disabled={busy} onClick={cancel} className={`${quietButton} mt-1.5`}>
          Cancel the invite
        </button>
      )}
      {link && <LinkField link={link} />}
      <Said>{said}</Said>
    </Section>
  );
}

function FriendsSection({ slug: initial }: { slug: string | null }) {
  const { canChange } = useList();
  const [slug, setSlug] = useState(initial);
  const [said, setSaid] = useState("");
  const [link, setLink] = useState<string | null>(null);
  const [busy, start] = useTransition();

  const change = (to: "on" | "replaced" | "off") => {
    if (busy || !canChange()) return;
    start(async () => {
      setSaid("");
      const done = await setFriendsLink(to).catch(() => false as const);
      if (!done) return setSaid(failed);
      setSlug(done.slug);
      setLink(null);
      if (to === "replaced") setSaid("There is a new link. The old one no longer works.");
      if (to === "off") setSaid("The link no longer works.");
    });
  };
  const copyLink = async () => {
    const url = `${window.location.origin}/s/${slug}`;
    if (await copy(url)) setSaid("The link is copied.");
    else setLink(url);
  };

  return (
    <Section title="Friends">
      <Toggle
        on={slug !== null}
        onChange={(on) => change(on ? "on" : "off")}
        hint="They can look, without notes, wants or IMDb ratings"
      >
        Link to view the list
      </Toggle>
      {slug !== null && (
        <div className="mt-3 flex gap-2.5">
          <button type="button" onClick={copyLink} className={`${outlineButton} flex-1`}>
            Copy the link
          </button>
          <button type="button" aria-disabled={busy} onClick={() => change("replaced")} className={outlineButton}>
            Replace it
          </button>
        </div>
      )}
      {link && <LinkField link={link} />}
      <Said>{said}</Said>
    </Section>
  );
}

/** Where the browser will not copy for us, the link is there to be selected. */
function LinkField({ link }: { link: string }) {
  return (
    <input
      readOnly
      aria-label="The link"
      value={link}
      onFocus={(event) => event.target.select()}
      className="mt-3 h-12 w-full rounded-button bg-raised px-3.5 text-16 outline-none"
    />
  );
}

function Said({ children }: { children: string }) {
  return (
    <p role="status" className="mt-2 text-14 text-soft empty:mt-0">
      {children}
    </p>
  );
}
