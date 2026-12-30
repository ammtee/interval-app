type Rgb = [red: number, green: number, blue: number];

/* The two text colours on top of a tint: ink and soft in globals.css. */
const ink: Rgb = [0xf2, 0xf0, 0xeb];
const soft: Rgb = [0xa6, 0xa2, 0x9a];
export const inkContrast = 7;
export const softContrast = 4.5;

function brightness([red, green, blue]: Rgb): number {
  const [r, g, b] = [red, green, blue].map((value) => {
    const part = value / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: Rgb, b: Rgb): number {
  const [dark, light] = [brightness(a), brightness(b)].toSorted((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

const readable = (colour: Rgb) =>
  contrast(ink, colour) >= inkContrast && contrast(soft, colour) >= softContrast;

/** Darkens a colour, keeping its hue, until both text colours can be read on it. */
export function darken(colour: Rgb): Rgb {
  for (let share = 1; share > 0; share -= 0.02) {
    const darker = colour.map((value) => Math.round(value * share)) as Rgb;
    if (readable(darker)) return darker;
  }
  return [0, 0, 0];
}

export const toHex = (colour: Rgb): string =>
  `#${colour.map((value) => value.toString(16).padStart(2, "0")).join("")}`.toUpperCase();

export const fromHex = (hex: string): Rgb =>
  [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16)) as Rgb;

/**
 * The colour the artwork melts into. Takes the most common colour, leaning towards colourful ones,
 * and darkens it. Pixels are red, green, blue, one byte each.
 */
export function tintFrom(pixels: Uint8Array): string {
  const groups = new Map<number, { weight: number; sum: Rgb }>();
  for (let at = 0; at + 2 < pixels.length; at += 3) {
    const colour: Rgb = [pixels[at], pixels[at + 1], pixels[at + 2]];
    const most = Math.max(...colour);
    const saturation = most === 0 ? 0 : (most - Math.min(...colour)) / most;
    // Very dark pixels look colourful by arithmetic but not to the eye.
    const weight = 0.15 + saturation * Math.min(1, most / 80);
    const key = (colour[0] >> 5) * 64 + (colour[1] >> 5) * 8 + (colour[2] >> 5);
    const group = groups.get(key) ?? { weight: 0, sum: [0, 0, 0] };
    group.weight += weight;
    colour.forEach((value, index) => (group.sum[index] += value * weight));
    groups.set(key, group);
  }
  const top = [...groups.values()].toSorted((a, b) => b.weight - a.weight)[0];
  if (!top) return toHex([0x12, 0x12, 0x11]);
  return toHex(darken(top.sum.map((value) => value / top.weight) as Rgb));
}
