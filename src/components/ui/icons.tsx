import type { ReactNode } from "react";

/* One set: a 24px grid, round ends, 2px stroke. Taken from the approved mockups. */

type IconProps = {
  className?: string;
  /** Solid, for the current tab and the star. */
  filled?: boolean;
  strokeWidth?: number;
};

function Icon({
  children,
  className = "size-6",
  filled = false,
  strokeWidth = 2,
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {children}
    </svg>
  );
}

function icon(shape: ReactNode) {
  return function NamedIcon(props: IconProps) {
    return <Icon {...props}>{shape}</Icon>;
  };
}

export const HomeIcon = icon(<path d="M4 10.5L12 4l8 6.5V20H4Z" />);
export const BrowseIcon = icon(<path d="M4 4h6.5v16H4ZM13.5 4H20v16h-6.5Z" />);
export const PlusIcon = icon(<path d="M12 4v16M4 12h16" />);
export const CheckIcon = icon(<path d="M4 12.5l5 5L20 6.5" />);
export const SearchIcon = icon(
  <>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5" />
  </>,
);
export const SettingsIcon = icon(
  <>
    <circle cx="12" cy="12" r="6.5" />
    <circle cx="12" cy="12" r="2" />
    <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
  </>,
);
export const ShuffleIcon = icon(
  <path d="M3 7h3.5c5 0 6 10 11 10H21M3 17h3.5c1.8 0 3-1.3 4-3M13.5 10c1-1.7 2.2-3 4-3H21M18 4l3 3-3 3M18 14l3 3-3 3" />,
);
export const ChooseIcon = icon(
  <>
    <path d="M4 7h9M19 7h1M4 17h1M11 17h9" />
    <circle cx="16" cy="7" r="2.5" />
    <circle cx="8" cy="17" r="2.5" />
  </>,
);
export const SortIcon = icon(<path d="M8 4v16M4 16l4 4 4-4M16 20V4M12 8l4-4 4 4" />);
export const BackIcon = icon(<path d="M20 12H4M11 5l-7 7 7 7" />);
export const CloseIcon = icon(<path d="M6 6l12 12M18 6L6 18" />);
export const ClockIcon = icon(
  <>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7v5l3.5 2" />
  </>,
);
export const FilmIcon = icon(
  <>
    <rect x="3.5" y="5" width="17" height="14" rx="2" />
    <path d="M8 5v14M16 5v14M3.5 12h17" />
  </>,
);
export const SeriesIcon = icon(
  <>
    <rect x="3.5" y="7" width="17" height="12" rx="2" />
    <path d="M8 3l4 4 4-4" />
  </>,
);
/* Not in the mockups, which show no game facts. Drawn to match. */
export const GameIcon = icon(
  <path d="M8 7h8a5 5 0 0 1 5 5v3a2.5 2.5 0 0 1-4.6 1.4L15.5 15h-7l-.9 1.4A2.5 2.5 0 0 1 3 15v-3a5 5 0 0 1 5-5ZM8 9.5v3M6.5 11h3M15.5 11h.01" />,
);

export function StarIcon({ className }: { className?: string }) {
  return (
    <Icon className={className} filled strokeWidth={0}>
      <path d="M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.6 3 1.2-6.2L3 9.5l6.3-.8Z" />
    </Icon>
  );
}

export function PlayIcon({ className }: { className?: string }) {
  return (
    <Icon className={className} filled strokeWidth={0}>
      <path d="M7 4l13 8-13 8Z" />
    </Icon>
  );
}
