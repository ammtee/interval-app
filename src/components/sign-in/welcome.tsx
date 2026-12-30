import Image from "next/image";
import type { ReactNode } from "react";

/** Artwork above, words below. Sign-in and the invite share it. */
/** Artwork above, words below. Sign-in and the invite share it. */
export function Welcome({ children }: { children: ReactNode }) {
  return (
    <main className="relative isolate flex min-h-svh flex-col justify-end px-gutter pb-[calc(34px+env(safe-area-inset-bottom))] [--tint:var(--color-ground)] laptop:justify-center laptop:pb-0">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-[69svh] laptop:art-frame">
        <Image src="/sample/klaus.svg" alt="" fill preload unoptimized className="object-cover" />
        <div className="absolute inset-x-0 -bottom-px h-90 bg-linear-to-b from-transparent to-ground laptop:art-melt" />
      </div>
      <div className="laptop:ml-(--art-width) laptop:max-w-110">{children}</div>
    </main>
  );
}
