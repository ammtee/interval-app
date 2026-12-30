/** Rough width of a character in Coolvetica, as a share of the type size. Slightly generous. */
function characterWidth(character: string): number {
  if (/[ijl'’.,:;!|]/.test(character)) return 0.26;
  if (/[ftrI1\s()-]/.test(character)) return 0.34;
  if (/[mwMW@%&]/.test(character)) return 0.8;
  if (/[A-Z]/.test(character)) return 0.62;
  return 0.52;
}

function textWidth(text: string): number {
  return [...text].reduce((sum, character) => sum + characterWidth(character), 0);
}

/** How many lines a title takes, or Infinity when a word is wider than the line. */
export function lineCount(title: string, size: number, width: number): number {
  const space = characterWidth(" ") * size;
  let lines = 1;
  let used = 0;
  for (const word of title.split(/\s+/)) {
    const wordWidth = textWidth(word) * size;
    if (wordWidth > width) return Infinity;
    if (used > 0 && used + space + wordWidth > width) {
      lines += 1;
      used = wordWidth;
    } else {
      used += (used > 0 ? space : 0) + wordWidth;
    }
  }
  return lines;
}

/**
 * The largest size that sets the title in the preferred number of lines. Failing that, the
 * largest that fits the most lines allowed. Titles are never cut off.
 */
export function titleSize<Size extends number>(
  title: string,
  options: { sizes: readonly Size[]; width: number; preferred: number; most: number },
): Size {
  const { sizes, width, preferred, most } = options;
  const fits = (limit: number) =>
    sizes.find((size) => lineCount(title, size, width) <= limit);
  return fits(preferred) ?? fits(most) ?? sizes[sizes.length - 1];
}
