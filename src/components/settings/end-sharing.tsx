"use client";

import { useRef, useState, useTransition } from "react";
import { useList } from "@/components/list/list-provider";
import { dangerButton, outlineButton, quietButton } from "@/components/ui/button";
import { partnerWords } from "@/lib/domain/partner";

/** The owner removes the other person, who can also leave. Asked twice, as it cannot be undone. */
export function EndSharing() {
  const { joined, owner, partner, endSharing, canChange } = useList();
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [busy, start] = useTransition();
  const opener = useRef<HTMLButtonElement>(null);
  if (!joined) return null;

  const { subject, object, whose } = partnerWords(partner);
  const [first, action, text] = owner
    ? [
        `Remove ${object} from this list`,
        `Remove ${object}`,
        `${subject} will no longer see this list. ${whose[0].toUpperCase()}${whose.slice(1)} wants and episodes are deleted. Titles ${subject.toLowerCase()} added stay.`,
      ]
    : [
        "Leave this list",
        "Leave the list",
        "You will no longer see this list. Your wants and episodes are deleted. Titles you added stay.",
      ];

  const go = () => {
    if (busy || !canChange()) return;
    start(async () => {
      setFailed(false);
      if (!(await endSharing())) setFailed(true);
    });
  };
  const cancel = () => {
    setAsking(false);
    setFailed(false);
    // Back to where the keyboard was, once that button can be reached again.
    requestAnimationFrame(() => opener.current?.focus());
  };

  return (
    <div className="mt-4">
      {asking ? (
        <div role="group" aria-label={first}>
          <p className="text-soft">{text}</p>
          <div className="mt-3 flex gap-2.5">
            <button type="button" autoFocus onClick={cancel} className={`${outlineButton} flex-1`}>
              Cancel
            </button>
            <button type="button" aria-disabled={busy} onClick={go} className={`${dangerButton} flex-1`}>
              {busy ? "One moment" : action}
            </button>
          </div>
          <p role="status" className="mt-2 text-14 text-soft empty:mt-0">
            {failed && "That did not work, and nothing was changed. Try again."}
          </p>
        </div>
      ) : (
        <button ref={opener} type="button" onClick={() => setAsking(true)} className={`${quietButton} text-danger`}>
          {first}
        </button>
      )}
    </div>
  );
}
