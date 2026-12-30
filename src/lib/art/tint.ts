import sharp from "sharp";
import { tintFrom } from "../domain/tint.ts";
import { sizedArt } from "./sizes.ts";

/** The tint of a picture on TMDB or IGDB, or null if it could not be read. Server only. */
export async function tintOf(src: string): Promise<string | null> {
  try {
    const reply = await fetch(sizedArt(src, 185), { signal: AbortSignal.timeout(10_000) });
    if (!reply.ok) return null;
    const picture = sharp(Buffer.from(await reply.arrayBuffer()));
    const { width, height } = await picture.metadata();
    // The page takes over from the lower part of the picture, so that part decides.
    const top = Math.floor(height * 0.35);
    const pixels = await picture
      .extract({ left: 0, top, width, height: height - top })
      .resize(48, 48, { fit: "fill" })
      .flatten({ background: "#121211" })
      .toColourspace("srgb")
      .removeAlpha()
      .raw()
      .toBuffer();
    return tintFrom(pixels);
  } catch {
    return null;
  }
}
