"use server";

import { randomBytes, randomUUID } from "node:crypto";
import { sampleMode } from "@/lib/sample-mode";
import { createClient, signedInId } from "@/lib/supabase/server";
import { readPeople } from "./read-list";
import { ownList, waitingInvite } from "./sharing";

const weekMs = 7 * 24 * 60 * 60 * 1000;

/** The invite that is waiting, or a new one. Null when it could not be made. */
export async function sendInvite(): Promise<{ token: string; until: number } | null> {
  if (sampleMode) return { token: randomUUID(), until: Date.now() + weekMs };
  const db = await createClient();
  const list = await ownList(db);
  if (!list) return null;
  const waiting = await waitingInvite(db);
  if (waiting) return waiting;
  // Only old ones are left, and nobody used them.
  await db.from("invites").delete().eq("list_id", list.id).is("accepted_at", null);
  const { data, error } = await db
    .from("invites").insert({ list_id: list.id }).select("token, expires_at").single();
  return error ? null : { token: data.token, until: Date.parse(data.expires_at) };
}

/** Whoever has the link can no longer use it. False when nothing was changed. */
export async function cancelInvite(): Promise<boolean> {
  if (sampleMode) return true;
  const db = await createClient();
  const list = await ownList(db);
  if (!list) return false;
  const { error } = await db.from("invites").delete().eq("list_id", list.id).is("accepted_at", null);
  return !error;
}

/**
 * The owner removes the other person, and the other person leaves. The access rules allow nothing
 * else. What was theirs on the list goes with them (0005_leaving.sql).
 */
export async function endSharing(): Promise<boolean> {
  if (sampleMode) return true;
  const db = await createClient();
  const me = await signedInId(db);
  if (!me) return false;
  const list = await ownList(db);
  const editor = db.from("list_members").delete().eq("role", "editor");
  const { error } = await (list ? editor.eq("list_id", list.id) : editor.eq("user_id", me));
  if (error) return false;
  return (await readPeople(db)) === (list ? 1 : 0);
}

/**
 * The friends' link. Replacing it, or turning it off, ends the old address for good. Returns what
 * it now is, or false when nothing was changed.
 */
export async function setFriendsLink(to: "on" | "replaced" | "off"): Promise<{ slug: string | null } | false> {
  const slug = to === "off" ? null : randomBytes(16).toString("base64url");
  if (sampleMode) return { slug };
  const db = await createClient();
  const list = await ownList(db);
  if (!list) return false;
  // Turned on already, on another device.
  if (to === "on" && list.slug) return { slug: list.slug };
  const { data, error } = await db.from("lists").update({ public_slug: slug }).eq("id", list.id).select("id");
  return !error && data.length === 1 && { slug };
}
