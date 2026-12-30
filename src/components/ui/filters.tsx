import type { ReactNode } from "react";

type Option<Value> = { value: Value; label: string; icon?: ReactNode };

type FiltersProps<Value> = {
  /** What is being chosen, for screen readers. */
  label: string;
  options: readonly Option<Value>[];
  value: Value;
  onChange: (value: Value) => void;
};

/** Separate outlined choices that wrap. Any number can be on, up to a limit the caller sets. */
export function Chips<Value extends string>({
  label,
  options,
  chosen,
  onToggle,
  full = false,
}: {
  label: string;
  options: readonly Value[];
  chosen: readonly Value[];
  onToggle: (value: Value) => void;
  /** True when no more can be added. Chosen ones can still be taken off. */
  full?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((value) => {
        const on = chosen.includes(value);
        return (
          <button
            key={value}
            type="button"
            aria-pressed={on}
            disabled={full && !on}
            onClick={() => onToggle(value)}
            className="h-11.5 rounded-button border border-outline px-4.25 text-15 font-medium disabled:text-idle aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-on-ink"
          >
            {value}
          </button>
        );
      })}
    </div>
  );
}

/** Joined choices in one raised group, one filled in. */
export function Segments<Value extends string | number | null>({
  label,
  options,
  value: chosen,
  onChange,
  tall = false,
}: FiltersProps<Value> & { tall?: boolean }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="grid auto-cols-fr grid-flow-col gap-1 rounded-group bg-raised p-1"
    >
      {options.map(({ value, label: name, icon }) => (
        <button
          key={name}
          type="button"
          aria-pressed={value === chosen}
          onClick={() => onChange(value)}
          className={`flex min-w-0 items-center justify-center gap-2.25 rounded-segment text-15 font-semibold whitespace-nowrap aria-pressed:bg-ink aria-pressed:text-on-ink ${tall ? "h-12" : "h-11.5"}`}
        >
          {icon}
          {name}
        </button>
      ))}
    </div>
  );
}

/** The large headings that switch between Movies, Seasons and Games. */
export function HeadingTabs<Value extends string>(props: FiltersProps<Value>) {
  return (
    // Scrolls only if it must, which is with Inter Tight on a narrow phone. The padding leaves room
    // for the keyboard outline.
    <div role="group" aria-label={props.label} className="scroll-row -my-2 flex gap-4.5 px-gutter py-2">
      {props.options.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          aria-pressed={value === props.value}
          onClick={() => props.onChange(value)}
          className="type-display min-h-12 shrink-0 text-29 text-idle aria-pressed:text-ink"
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/** A row of plain words that scrolls sideways. */
export function WordFilters<Value extends string | null>(props: FiltersProps<Value>) {
  return (
    <div
      role="group"
      aria-label={props.label}
      className="scroll-row flex gap-5 px-gutter text-15 whitespace-nowrap"
    >
      {props.options.map(({ value, label }) => (
        <button
          key={label}
          type="button"
          aria-pressed={value === props.value}
          onClick={(event) => {
            props.onChange(value);
            event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
          }}
          className="relative min-h-12 shrink-0 before:absolute before:-inset-x-3.25 before:inset-y-0 text-soft aria-pressed:font-semibold aria-pressed:text-ink"
        >
          {label}
        </button>
      ))}
    </div>
  );
}
