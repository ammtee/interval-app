import { FullArt } from "@/components/title/full-art";
import type { Title } from "@/lib/domain/title";

export type Layer = { key: number; title: Title };

/**
 * The artwork and its tint behind Home. The newest layer fades in over the ones before. The first
 * has nothing to fade over, so it shows at once: fading it in only made opening the app slower.
 */
export function Backdrop({ layers }: { layers: Layer[] }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10">
      {layers.map(({ key, title }, index) => (
        <div
          key={key}
          className={`${index > 0 ? "arrive-tint" : ""} absolute inset-0 overflow-hidden bg-ground`}
          style={title.tint ? { backgroundColor: title.tint } : undefined}
        >
          <div className={`${index > 0 ? "arrive-art" : ""} absolute inset-x-0 top-0 h-[66svh] bg-raised-2 laptop:h-svh`}>
            <FullArt title={title} sizes="100vw" wide urgent className="laptop:object-[50%_32%]" />
          </div>
          <div className="art-dim top-[calc(66svh-350px)] h-[350px] laptop:hidden" />
          <div className="art-dim inset-y-0 hidden bg-linear-to-r from-dim from-30% to-white to-65% laptop:block" />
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
