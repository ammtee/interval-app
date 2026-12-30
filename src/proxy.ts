import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { sampleMode } from "@/lib/sample-mode";
import { supabaseKeys } from "@/lib/supabase/keys";

/** Keeps the session fresh, and sends anyone signed out to the sign-in screen, unless a page is for everyone. */
export async function proxy(request: NextRequest) {
  // Friends with the link are nobody in particular, so no session is looked at. The offline page is
  // the same for everyone, and is fetched by the service worker.
  const open = request.nextUrl.pathname.startsWith("/s/") || request.nextUrl.pathname === "/offline";
  if (sampleMode || open) return NextResponse.next();

  let response = NextResponse.next({ request });
  const supabase = createServerClient(...supabaseKeys(), {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(changed, headers) {
        for (const { name, value } of changed) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of changed) response.cookies.set(name, value, options);
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
      },
    },
  });
  // Nothing may run between the lines above and this one, or sessions can be lost.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims);

  const { pathname } = request.nextUrl;
  const onSignIn = pathname === "/sign-in";
  // The API answers signed-out calls itself, with a plain refusal instead of a page. An invite is
  // opened before signing in.
  const itself = pathname.startsWith("/auth/") || pathname.startsWith("/api/") || pathname === "/invite";
  if (itself || signedIn !== onSignIn) return response;

  // The new response carries any refreshed cookies, and the headers that stop it being cached.
  const redirect = NextResponse.redirect(new URL(signedIn ? "/" : "/sign-in", request.url));
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  for (const name of ["cache-control", "expires", "pragma"]) {
    const value = response.headers.get(name);
    if (value) redirect.headers.set(name, value);
  }
  return redirect;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|sw\\.js$|manifest\\.webmanifest$|.*\\.(?:svg|png|jpg|jpeg|webp|ico|woff2)$).*)"],
};
