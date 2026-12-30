import type { NextRequest } from "next/server";

/** Browsers say where a request comes from, and no page can change that. */
export function fromHere(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  return origin !== null && URL.canParse(origin) && new URL(origin).host === request.headers.get("host");
}
