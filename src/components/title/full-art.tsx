import Image, { getImageProps } from "next/image";
import { fullArt, type Title } from "@/lib/domain/title";

/** The one picture that fills a screen, without words on it where there is one. */
export function FullArt({
  title,
  sizes,
  className = "",
  wide = false,
  urgent = false,
}: {
  title: Title;
  sizes: string;
  className?: string;
  /** On a laptop, the wide picture instead of the poster. */
  wide?: boolean;
  /** The first thing to be seen, so it should not wait. */
  urgent?: boolean;
}) {
  const src = fullArt(title);
  if (!src) return null;
  const common = {
    alt: "",
    fill: true,
    sizes,
    draggable: false,
    unoptimized: src.endsWith(".svg"),
    className: `object-cover ${className}`,
  };
  if (wide && title.backdropUrl) {
    const { props: laptop } = getImageProps({ ...common, src: title.backdropUrl });
    const { props: phone } = getImageProps({ ...common, src, loading: "eager", fetchPriority: "high" });
    return (
      <picture>
        <source media="(min-width: 900px)" srcSet={laptop.srcSet} sizes={sizes} />
        <img {...phone} alt="" />
      </picture>
    );
  }
  return <Image {...common} src={src} {...(urgent ? { preload: true } : { loading: "eager" as const })} alt="" />;
}
