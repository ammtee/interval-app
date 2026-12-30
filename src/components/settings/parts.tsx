import type { ReactNode } from "react";

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-9">
      <h2 className="type-display mb-3 text-21">{title}</h2>
      {children}
    </section>
  );
}

export function Toggle({
  on,
  onChange,
  hint,
  children,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  hint: string;
  children: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="flex min-h-12 w-full items-center justify-between gap-5 text-left"
    >
      <span>
        <span className="block text-16 font-semibold">{children}</span>
        <span className="block text-14 text-soft">{hint}</span>
      </span>
      <span className={`relative h-7.5 w-13 shrink-0 rounded-full ${on ? "bg-ink" : "bg-track"}`}>
        <span
          className={`absolute top-0.75 left-0.75 size-6 rounded-full transition-transform duration-want ${on ? "translate-x-5.5 bg-on-ink" : "bg-ink"}`}
        />
      </span>
    </button>
  );
}
