import Image from "next/image";
import type { Title } from "@/lib/domain/title";

export type Layer = { key: number; title: Title };

/** The artwork and its tint behind Home. The newest layer fades in over the ones before. */
export function Backdrop({ layers }: { layers: Layer[] }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10">
      {layers.map(({ key, title }) => (
        <div
          key={key}
          className="arrive-tint absolute inset-0 overflow-hidden bg-ground"
          style={title.tint ? { backgroundColor: title.tint } : undefined}
        >
          <div className="arrive-art absolute inset-x-0 top-0 h-[66svh] bg-raised-2">
            {title.posterUrl && (
              <Image
                src={title.posterUrl}
                alt=""
                fill
                sizes="100vw"
                preload
                unoptimized={title.posterUrl.endsWith(".svg")}
                className="object-cover"
              />
            )}
          </div>
          <div className="absolute inset-x-0 top-0 h-30 bg-linear-to-b from-shade to-transparent" />
          <div
            className="absolute inset-x-0 top-[calc(66svh-288px)] h-72.5 bg-linear-to-b from-transparent to-(--tint)"
            style={{ "--tint": title.tint ?? "var(--color-ground)" } as React.CSSProperties}
          />
        </div>
      ))}
    </div>
  );
}
