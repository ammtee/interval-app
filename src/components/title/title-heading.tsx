import { titleSize } from "@/lib/domain/title-size";

const sizeClass = {
  78: "text-78",
  60: "text-60",
  46: "text-46",
  38: "text-38",
  32: "text-32",
  26: "text-26",
  24: "text-24",
};

const looks = {
  home: [60, 46, 38, 32, 26, 24] as const,
  page: [78, 60, 46, 38, 32, 26, 24] as const,
};

/** The narrowest phone we support, less its two margins. */
const line = 320;

/** The name of a title over its artwork. Long ones step down, then wrap to three lines. */
export function TitleHeading({ children, look }: { children: string; look: keyof typeof looks }) {
  const size = titleSize<keyof typeof sizeClass>(children, {
    sizes: looks[look],
    width: line,
    preferred: 2,
    most: 3,
  });
  return (
    <h1 className={`type-display leading-title wrap-break-word ${sizeClass[size]}`}>{children}</h1>
  );
}
