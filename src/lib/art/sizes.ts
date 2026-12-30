/* TMDB and IGDB keep every picture ready in set sizes, so nothing has to resize them for us. */

const tmdb = "https://image.tmdb.org/t/p/";
const posterWidths = [92, 154, 185, 342, 500, 780];
const igdb = "https://images.igdb.com/igdb/image/upload/";
const coverWidths: [size: string, width: number][] = [["t_cover_small", 90], ["t_cover_big", 264], ["t_cover_big_2x", 528]];

/** The address of the smallest ready-made picture that is wide enough. Others are left alone. */
export function sizedArt(src: string, width: number): string {
  if (src.startsWith(tmdb)) {
    const file = src.slice(src.lastIndexOf("/") + 1);
    const enough = posterWidths.find((ready) => ready >= width);
    return `${tmdb}w${enough ?? 1280}/${file}`;
  }
  if (src.startsWith(igdb)) {
    const file = src.slice(src.lastIndexOf("/") + 1);
    const size = coverWidths.find(([, ready]) => ready >= width)?.[0] ?? "t_1080p";
    return `${igdb}${size}/${file}`;
  }
  return src;
}
