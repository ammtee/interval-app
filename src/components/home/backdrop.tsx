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
          <div className="arrive-art absolute inset-x-0 top-0 h-[66svh] bg-raised-2 laptop:h-svh">
            {title.posterUrl && (
              <Image
                src={title.posterUrl}
                alt=""
                fill
                sizes="100vw"
                preload
                unoptimized={title.posterUrl.endsWith(".svg")}
                className="object-cover laptop:object-[50%_32%]"
              />
            )}
          </div>
          <div
            className="absolute inset-y-0 left-0 hidden w-3/5 bg-linear-to-r from-(--tint) to-transparent opacity-80 laptop:block"
            style={{ "--tint": title.tint ?? "var(--color-ground)" } as React.CSSProperties}
          />
          <div className="absolute inset-x-0 top-0 h-30 bg-linear-to-b from-shade to-transparent" />
          <div
            className="absolute inset-x-0 top-[calc(66svh-288px)] h-72.5 bg-linear-to-b from-transparent to-(--tint) laptop:top-[25svh] laptop:h-[calc(75svh+1px)]"
            style={{ "--tint": title.tint ?? "var(--color-ground)" } as React.CSSProperties}
          />
        </div>
      ))}
    </div>
  );
}
