import "server-only";
import { z } from "zod";
import type { createClient } from "@/lib/supabase/server";

/** Why somebody could not join, in the words the address uses. */
export const inviteProblems = ["ended", "full", "has-list", "address", "google", "failed"] as const;
export type InviteProblem = (typeof inviteProblems)[number];

/** Keeps the invite while its person is away at Google. The page's own code cannot read it. */
export const inviteCookie = {
  name: "interval-invite",
  options: {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  },
} as const;

export const inviteToken = z.uuid();

/** Joins the list as the person signed in. Null when they are on it, now or already. */
export async function acceptInvite(
  db: Awaited<ReturnType<typeof createClient>>,
  token: string,
): Promise<InviteProblem | null> {
  if (!inviteToken.safeParse(token).success) return "ended";
  const { error } = await db.rpc("accept_invite", { invite_token: token });
  if (!error) return null;
  // The database's own sentences, from accept_invite in 0001_init.sql.
  if (error.message.includes("already on this list")) return null;
  if (error.message.includes("expired or was already used")) return "ended";
  if (error.message.includes("already has two people")) return "full";
  if (error.message.includes("already have a list")) return "has-list";
  // Never the token.
  console.error("An invite was not accepted:", error.code);
  return "failed";
}
