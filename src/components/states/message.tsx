import type { ReactNode } from "react";

/** A whole screen with one thing to say, and what to do about it. */
export function Message({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <main className="flex min-h-svh flex-col items-start justify-center gap-3 px-gutter pb-nav-clear laptop:mx-auto laptop:max-w-184">
      <h1 className="type-display text-32">{title}</h1>
      <p className="max-w-100 text-soft">{children}</p>
      {action && <div className="mt-3 flex flex-wrap gap-2.5">{action}</div>}
    </main>
  );
}
