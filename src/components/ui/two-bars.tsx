type TwoBarsProps = {
  /** The person holding the phone. Always the left bar. */
  you: boolean;
  /** The other person. Always the right bar. */
  partner: boolean;
  /** What the bars mean here, for screen readers, such as "You both want this". Empty when the
      words beside them say it already, or they are only the logo. */
  label: string;
  className?: string;
};

export function TwoBars({
  you,
  partner,
  label,
  className = "h-6 w-5",
}: TwoBarsProps) {
  return (
    <svg
      viewBox="0 0 18 22"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      className={`shrink-0 ${className}`}
    >
      <Bar x={0} filled={you} />
      <Bar x={11} filled={partner} />
    </svg>
  );
}

function Bar({ x, filled }: { x: number; filled: boolean }) {
  // Inset by half the stroke, so both kinds of bar have the same outer size.
  return (
    <rect
      x={x + 1}
      y={1}
      width={5}
      height={20}
      rx={1}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={2}
    />
  );
}
