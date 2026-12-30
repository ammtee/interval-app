import Image from "next/image";
import { mainButton, outlineButton } from "@/components/ui/button";

/** The other side of picture 11b. Nothing plays until this is accepted. */
export function ReceiveAsk() {
  return (
    <main className="relative isolate flex min-h-svh flex-col justify-end px-gutter pb-[calc(34px+env(safe-area-inset-bottom))] [--tint:var(--color-ground)] laptop:justify-center laptop:pb-0">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-[69svh] laptop:art-frame">
        <Image src="/sample/klaus.svg" alt="" fill preload unoptimized className="object-cover" />
        <div className="absolute inset-x-0 -bottom-px h-90 bg-linear-to-b from-transparent to-ground laptop:art-melt" />
      </div>
      <div className="laptop:ml-(--art-width) laptop:max-w-110">
        <p className="text-18 font-semibold">She wants to show you</p>
        <h1 className="type-display mt-2.5 text-66 leading-title">Klaus</h1>
        <p className="mt-3 text-on-tint">
          It plays from her phone. A whole film can use several gigabytes, so Wi-Fi is best.
        </p>
        <div className="mt-7 flex gap-2.5">
          <button type="button" className={`${mainButton} flex-1`}>
            Watch it
          </button>
          <button type="button" className={outlineButton}>
            Not now
          </button>
        </div>
      </div>
    </main>
  );
}

export function ReceiveLive({ lost = false }: { lost?: boolean }) {
  return (
    <main className="flex min-h-svh flex-col laptop:mx-auto laptop:max-w-180">
      <div className="flex h-24 items-center justify-between pt-[env(safe-area-inset-top)] pr-3 pl-gutter">
        <h1 className="text-17 font-semibold">Klaus</h1>
        <button type="button" className="press flex h-12 items-center px-3 font-semibold">
          Leave
        </button>
      </div>
      <div className={`relative aspect-video w-full overflow-hidden bg-raised ${lost ? "opacity-35" : ""}`}>
        <Image src="/sample/klaus.svg" alt="" fill preload unoptimized className="object-cover object-[50%_62%]" />
      </div>
      <div className="flex flex-1 flex-col items-center justify-center px-7 py-10 text-center">
        <p role="status" className="type-display text-40">
          {lost ? "Finding her again" : "You’re watching together"}
        </p>
        <p className="mt-3 max-w-77.5 text-16 text-balance text-soft">
          {lost
            ? "The connection dropped. It starts again by itself, at the same place."
            : "She can take an interval, and so can you."}
        </p>
      </div>
      <div className="px-gutter pb-[calc(34px+env(safe-area-inset-bottom))] text-center">
        <button type="button" disabled={lost} className={`${mainButton} w-full disabled:bg-raised-2 disabled:text-soft`}>
          Take an interval
        </button>
        <p className="mt-6 text-14 text-soft">{lost ? "No connection" : "0.4 GB so far"}</p>
      </div>
    </main>
  );
}
