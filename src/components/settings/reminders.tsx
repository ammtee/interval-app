"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useList } from "@/components/list/list-provider";
import { outlineButton } from "@/components/ui/button";
import { reminderState, startReminders, stopReminders, type ReminderState } from "@/lib/push/this-device";
import { Section, Toggle } from "./parts";

const failed = "That did not work, and nothing was changed. Try again.";

/** A notification on release day. Off until it is turned on here, on each device. */
export function Reminders({ pushKey }: { pushKey: string }) {
  const { canChange } = useList();
  const [state, setState] = useState<ReminderState | "asking">("asking");
  const [said, setSaid] = useState("");
  const [busy, start] = useTransition();
  // Counts the taps, so a look that began before one cannot undo it.
  const taps = useRef(0);

  useEffect(() => {
    let current = true;
    const look = () => {
      // Permission can be changed in the phone's own settings, and this screen come back to.
      if (document.visibilityState !== "visible") return;
      const before = taps.current;
      void reminderState().catch(() => "off" as const).then((now) => current && before === taps.current && setState(now));
    };
    look();
    document.addEventListener("visibilitychange", look);
    return () => {
      current = false;
      document.removeEventListener("visibilitychange", look);
    };
  }, []);

  const change = (on: boolean) => {
    if (busy || !canChange()) return;
    taps.current += 1;
    start(async () => {
      setSaid("");
      try {
        if (on) setState(await startReminders(pushKey));
        else {
          await stopReminders();
          setState("off");
        }
      } catch {
        setState((now) => (now === "asking" ? "off" : now));
        setSaid(failed);
      }
    });
  };
  const test = () => {
    if (busy || !canChange()) return;
    start(async () => {
      setSaid("");
      const reply = await fetch("/api/reminders/test", { method: "POST", signal: AbortSignal.timeout(20_000) }).catch(() => null);
      setSaid(reply?.ok ? "Sent. It should be here in a moment." : "The test was not sent. Turn reminders off and on, then try again.");
    });
  };

  if (state === "unsupported") {
    return (
      <Section title="Reminders">
        <p className="text-soft">This browser cannot show reminders. On your phone, open Interval in Chrome.</p>
      </Section>
    );
  }
  return (
    <Section title="Reminders">
      <Toggle on={state === "on"} onChange={change} hint="Once, for each title either of you wants">
        Tell me on release day
      </Toggle>
      {state === "on" && (
        <button type="button" aria-disabled={busy} onClick={test} className={`${outlineButton} mt-3`}>
          Send a test
        </button>
      )}
      <p role="status" className="mt-2 text-14 text-soft empty:mt-0">
        {said || (state === "blocked" && "Notifications are blocked for Interval. Allow them in your browser or phone settings, then come back here.")}
      </p>
    </Section>
  );
}
