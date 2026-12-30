"use client";

import { useEffect } from "react";
import { forgetEverything } from "@/lib/offline/saved-list";

/** On the screens for somebody who is not on a list, so nothing of it stays on this device. */
export function Forget() {
  useEffect(() => void forgetEverything().catch(() => {}), []);
  return null;
}
