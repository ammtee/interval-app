"use client";

import Image, { getImageProps } from "next/image";
import { useState } from "react";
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
  // Without a connection, the small poster kept on this device is better than nothing.
  const [missing, setMissing] = useState<string | null>(null);
  const best = fullArt(title);
  const src = best === missing ? title.posterUrl : best;
  if (!src) return null;
  const common = {
    alt: "",
    fill: true,
    sizes,
    draggable: false,
    unoptimized: src.endsWith(".svg"),
    className: `object-cover ${className}`,
  };
  const onError = () => setMissing(best);
  if (wide && title.backdropUrl && best !== missing) {
    const { props: laptop } = getImageProps({ ...common, src: title.backdropUrl });
    const { props: phone } = getImageProps({ ...common, src, loading: "eager", fetchPriority: "high" });
    return (
      <picture>
        <source media="(min-width: 900px)" srcSet={laptop.srcSet} sizes={sizes} />
        <img {...phone} alt="" onError={onError} />
      </picture>
    );
  }
  return <Image {...common} src={src} onError={onError} {...(urgent ? { preload: true } : { loading: "eager" as const })} alt="" />;
}
