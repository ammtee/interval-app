import { titleSize } from "@/lib/domain/title-size";

const sizeClass = {
  78: "text-78",
  66: "text-66",
  60: "text-60",
  46: "text-46",
  38: "text-38",
  32: "text-32",
  26: "text-26",
  24: "text-24",
  21: "text-21",
  18: "text-18",
};

const looks = {
  home: [60, 46, 38, 32, 26, 24] as const,
  page: [78, 60, 46, 38, 32, 26, 24] as const,
  match: [66, 60, 46, 38, 32, 26, 24] as const,
  card: [46, 38, 32, 26, 24] as const,
  row: [26, 21, 18] as const,
};

/** The narrowest phone we support, less its margins. A card has its own inside those. */
const line = { home: 320, page: 320, match: 320, card: 272 };

/** The name of a title over its artwork. Long ones step down, then wrap to three lines. */
export function TitleHeading({
  children,
  look,
  level: Level = "h1",
}: {
  children: string;
  look: keyof typeof line;
  level?: "h1" | "h2";
}) {
  const size = titleSize<keyof typeof sizeClass>(children, {
    sizes: looks[look],
    width: line[look],
    preferred: 2,
    most: 3,
  });
  return (
    <Level className={`type-display leading-title wrap-break-word ${sizeClass[size]}`}>
      {children}
    </Level>
  );
}

/** The name of a title in a list row, beside its poster. */
export function RowHeading({ children }: { children: string }) {
  const size = titleSize<keyof typeof sizeClass>(children, {
    sizes: looks.row,
    width: 175,
    preferred: 2,
    most: 4,
  });
  return (
    <span className={`type-display wrap-break-word ${sizeClass[size]}`}>{children}</span>
  );
}
