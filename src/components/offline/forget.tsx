"use client";

import { useEffect } from "react";
import { stopReminders } from "@/lib/push/this-device";
import { forgetEverything } from "@/lib/offline/saved-list";

/** On the screens for somebody who is not on a list, so nothing of it stays on this device. */
export function Forget() {
  useEffect(() => {
    void forgetEverything().catch(() => {});
    void stopReminders().catch(() => {});
  }, []);
  return null;
}
