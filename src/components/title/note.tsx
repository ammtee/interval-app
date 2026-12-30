"use client";

import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useList } from "@/components/list/list-provider";
import { quietButton } from "@/components/ui/button";
import type { Title } from "@/lib/domain/title";

export function Note({ title }: { title: Title }) {
  const { setNote, unsavedNotes, forgetUnsavedNote } = useList();
  const [typed, setDraft] = useState<string | null>(null);
  // Writing that could not be saved comes back into the field.
  const draft = typed ?? unsavedNotes[title.id] ?? null;
  const field = useId();
  const editButton = useRef<HTMLButtonElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);

  const open = () => {
    flushSync(() => setDraft(title.note ?? ""));
    textarea.current?.focus();
  };
  const close = () => {
    flushSync(() => {
      setDraft(null);
      forgetUnsavedNote(title.id);
    });
    editButton.current?.focus();
  };

  if (draft !== null) {
    return (
      <form
        className="mt-5 border-t border-divide pt-3.5"
        onSubmit={(event) => {
          event.preventDefault();
          if (setNote(title.id, draft)) close();
        }}
      >
        <label htmlFor={field} className="text-on-tint">
          Your note
        </label>
        <textarea
          id={field}
          ref={textarea}
          value={draft}
          maxLength={500}
          rows={3}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") close();
          }}
          className="mt-2 block w-full resize-none rounded-button border border-rim bg-transparent p-3 text-16"
        />
        <div className="flex justify-end gap-6">
          <button type="button" onClick={close} className={quietButton}>
            Cancel
          </button>
          <button type="submit" className={quietButton}>
            Save note
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="mt-5 flex items-center justify-between gap-4 border-t border-divide pt-3.5">
      <p className="min-w-0 wrap-break-word whitespace-pre-line">
        <span className="block text-on-tint">Your note</span>
        {title.note ?? "Nothing written yet"}
      </p>
      <button
        ref={editButton}
        type="button"
        onClick={open}
        aria-label={title.note ? "Edit note" : "Add a note"}
        className={`${quietButton} min-w-touch justify-end pl-3`}
      >
        {title.note ? "Edit" : "Add"}
      </button>
    </div>
  );
}
