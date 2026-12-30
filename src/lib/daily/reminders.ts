import type { SupabaseClient } from "@supabase/supabase-js";
import type { Partner } from "../domain/partner.ts";
import { reminderDays, remindersFor, type ReleaseRow, type Reminder } from "../domain/reminders.ts";
import type { SavedDevice, sendPush } from "../push/send.ts";

/** Until midnight in Riyadh. After that it is no longer "today". */
const seconds = 6 * 60 * 60;
/** Postgres: something with this key is already there. */
const taken = "23505";

type Person = { id: string; devices: SavedDevice[]; reminders: Reminder[] };

/** Who would be told what at a moment, for the people who turned reminders on. Changes nothing. */
export async function planReminders(db: SupabaseClient, now: number): Promise<Person[]> {
  const { today, yesterday } = reminderDays(now);
  const [devices, members, profiles, titles] = await Promise.all([
    db.from("push_subscriptions").select("user_id, endpoint, p256dh, auth"),
    db.from("list_members").select("list_id, user_id"),
    db.from("profiles").select("id, partner_label, partner_pronoun"),
    db.from("titles")
      .select("id, list_id, title, kind, release_date, release_year, poster_url, wants(user_id, created_at)")
      .in("release_date", [today, yesterday]).eq("status", "want").neq("kind", "unsorted").is("deleted_at", null),
  ]);
  for (const { error } of [devices, members, profiles, titles]) {
    if (error) throw new Error(`Reminders did not load: ${error.message}`);
  }
  return members.data!.flatMap(({ list_id, user_id }) => {
    const theirs = devices.data!.filter((device) => device.user_id === user_id);
    const profile = profiles.data!.find(({ id }) => id === user_id);
    if (theirs.length === 0 || !profile) return [];
    const partner: Partner = { label: profile.partner_label, pronoun: profile.partner_pronoun };
    const rows = titles.data!.filter((title) => title.list_id === list_id) as ReleaseRow[];
    return [{ id: user_id, devices: theirs, reminders: remindersFor(user_id, partner, rows, now) }];
  });
}

/** Tells each person once about each title, on all their devices. */
export async function sendReminders(db: SupabaseClient, now: number, send: typeof sendPush) {
  const count = { sent: 0, failed: 0, already: 0 };
  const gone = new Set<string>();
  for (const { id, devices, reminders } of await planReminders(db, now)) {
    for (const { titleId, title, body, posterUrl } of reminders) {
      // Written down first, because the job can be run twice at once.
      const claim = await db.from("reminders_sent").insert({ title_id: titleId, user_id: id });
      if (claim.error) {
        if (claim.error.code === taken) count.already += 1;
        else count.failed += 1;
        continue;
      }
      const message = { title, body, picture: posterUrl, path: `/title/${titleId}`, tag: `out-${titleId}` };
      const answers = await Promise.all(
        devices.filter(({ endpoint }) => !gone.has(endpoint)).map(async (device) => {
          const answer = await send(device, message, seconds).catch((error: Error) => {
            console.error("A reminder was not sent:", error.message);
            return "failed" as const;
          });
          if (answer === "gone") gone.add(device.endpoint);
          return answer;
        }),
      );
      if (answers.includes("sent")) {
        count.sent += 1;
        continue;
      }
      // Nobody was told, so the next run may try again.
      if (answers.includes("failed")) count.failed += 1;
      await db.from("reminders_sent").delete().eq("title_id", titleId).eq("user_id", id);
    }
  }
  if (gone.size > 0) await db.from("push_subscriptions").delete().in("endpoint", [...gone]);
  return { ...count, gone: gone.size };
}
