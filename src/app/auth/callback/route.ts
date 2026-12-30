import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Google sends people back here, with a code to exchange for a session. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/", process.env.NEXT_PUBLIC_SITE_URL));
  }
  return NextResponse.redirect(new URL("/sign-in?problem=1", process.env.NEXT_PUBLIC_SITE_URL));
}
