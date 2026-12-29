type TwoBarsProps = {
  /** The person holding the phone. Always the left bar. */
  you: boolean;
  /** The other person. Always the right bar. */
  partner: boolean;
  /** What the bars mean here, for screen readers, such as "You both want this". */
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
      role="img"
      aria-label={label}
      className={`shrink-0 ${className}`}
    >
      <Bar x={0} filled={you} />
      <Bar x={11} filled={partner} />
    </svg>
  );
}

function Bar({ x, filled }: { x: number; filled: boolean }) {
  if (filled) {
    return (
      <rect x={x} y={0} width={7} height={22} rx={1.5} fill="currentColor" />
    );
  }
  // Inset by half the stroke, so both kinds of bar have the same outer size.
  return (
    <rect
      x={x + 0.8}
      y={0.8}
      width={5.4}
      height={20.4}
      rx={1}
      fill="none"
      strokeWidth={1.6}
      className="stroke-soft"
    />
  );
}
