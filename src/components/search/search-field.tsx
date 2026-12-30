"use client";

import { useEffect, useId, useRef } from "react";

/** The large underlined field of Add and Search. It is ready to type in at once. */
export function SearchField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const field = useId();
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus({ preventScroll: true }), []);
  return (
    <div className="mt-4">
      <label htmlFor={field} className="block text-14 leading-6.25 text-soft">
        {label}
      </label>
      <input
        id={field}
        ref={input}
        type="search"
        value={value}
        autoComplete="off"
        enterKeyHint="search"
        onChange={(event) => onChange(event.target.value)}
        className="type-display mt-1 block h-16 w-full appearance-none border-b-2 border-ink bg-transparent text-38 outline-none [&::-webkit-search-cancel-button]:hidden"
      />
    </div>
  );
}
