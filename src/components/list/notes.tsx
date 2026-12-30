"use client";

import { useEffect } from "react";
import { Notice } from "@/components/states/offline-note";
import { useList } from "./list-provider";

const staysMs = 6000;

/** Says so when something was not saved. */
export function Notes() {
  const { note, forgetNote } = useList();
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(forgetNote, staysMs);
    return () => clearTimeout(timer);
  }, [note, forgetNote]);
  return note && <Notice key={note.key}>{note.text}</Notice>;
}
