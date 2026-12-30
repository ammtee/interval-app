import { NextResponse, type NextRequest } from "next/server";
import { acceptInvite, inviteCookie } from "@/lib/invite/accept";
import { createClient } from "@/lib/supabase/server";

/** Google sends people back here, with a code to exchange for a session. */
export async function GET(request: NextRequest) {
  const go = (path: string) => NextResponse.redirect(new URL(path, process.env.NEXT_PUBLIC_SITE_URL));
  const { searchParams } = request.nextUrl;
  const invite = request.cookies.get(inviteCookie.name)?.value;
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      if (!invite) return go("/");
      const problem = await acceptInvite(supabase, invite);
      const response = go(problem ? `/invite?problem=${problem}` : "/?joined");
      if (problem !== "failed") response.cookies.delete(inviteCookie.name);
      return response;
    }
  }
  if (!invite) return go("/sign-in?problem=1");
  // The sign-up check in the database answers "This list is private." The invite is kept, so they
  // can try another address.
  const refused = searchParams.get("error_description")?.includes("private");
  return go(`/invite?problem=${refused ? "address" : "google"}`);
}
