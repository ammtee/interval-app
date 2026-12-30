/** What the saved list can show without a connection. Null for anything that has to ask the server. */
export type OfflineScreen =
  | { name: "home" | "browse" | "both" | "finished" | "all" | "search" | "tonight" | "credits" }
  | { name: "title" | "season"; id: string };

const plain = { "/": "home", "/browse": "browse", "/both": "both", "/finished": "finished", "/all": "all", "/search": "search", "/tonight": "tonight", "/credits": "credits" } as const;

export function offlineScreen(pathname: string): OfflineScreen | null {
  if (Object.hasOwn(plain, pathname)) return { name: plain[pathname as keyof typeof plain] };
  const title = /^\/title\/([^/]+)(\/season)?$/.exec(pathname);
  return title ? { name: title[2] ? "season" : "title", id: decodeURIComponent(title[1]) } : null;
}

/** Pages that are not part of the signed-in app. The service worker leaves these alone. */
const others = ["/s/", "/api/", "/auth/", "/sign-in", "/invite", "/import", "/review", "/foundation", "/offline"];

export const inTheApp = (pathname: string) => !others.some((start) => pathname.startsWith(start));
