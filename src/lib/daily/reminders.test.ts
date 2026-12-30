import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, expect, it, vi } from "vitest";
import type { Sent } from "../push/send";
import { sendReminders } from "./reminders";

/* The real job on a pretend database, with a pretend push service. */
type Row = Record<string, unknown>;
const now = Date.parse("2027-04-01T15:00:00Z");
let tables: Record<string, Row[]>;

function db(): SupabaseClient {
  const from = (name: string) => {
    const filters: ((row: Row) => boolean)[] = [];
    let remove = false;
    const query = {
      select: () => query,
      eq: (key: string, value: unknown) => { filters.push((row) => row[key] === value); return query; },
      neq: (key: string, value: unknown) => { filters.push((row) => row[key] !== value); return query; },
      is: (key: string, value: unknown) => { filters.push((row) => (row[key] ?? null) === value); return query; },
      in: (key: string, values: unknown[]) => { filters.push((row) => values.includes(row[key])); return query; },
      delete: () => { remove = true; return query; },
      insert: async (row: Row) => {
        const there = tables[name].some((old) => old.title_id === row.title_id && old.user_id === row.user_id);
        if (there) return { error: { code: "23505" } };
        tables[name].push(row);
        return { error: null };
      },
      then: (done: (reply: unknown) => unknown) => {
        const found = tables[name].filter((row) => filters.every((filter) => filter(row)));
        if (remove) tables[name] = tables[name].filter((row) => !found.includes(row));
        return Promise.resolve({ data: found, error: null }).then(done);
      },
    };
    return query;
  };
  return { from } as unknown as SupabaseClient;
}

const device = (user_id: string, name: string) => ({ user_id, endpoint: `https://fcm.googleapis.com/${name}`, p256dh: "p", auth: "a" });
beforeEach(() => {
  const wants = ["a", "b"].map((user_id) => ({ user_id, created_at: "2027-01-01T00:00:00Z" }));
  tables = {
    push_subscriptions: [device("a", "a1"), device("a", "a2"), device("b", "b1")],
    list_members: [{ list_id: "L", user_id: "a" }, { list_id: "L", user_id: "b" }],
    profiles: [{ id: "a", partner_label: "Her", partner_pronoun: "she" }, { id: "b", partner_label: "Him", partner_pronoun: "he" }],
    titles: [{ id: "t", list_id: "L", title: "Kagurabachi", kind: "series", status: "want", release_date: "2027-04-01", release_year: 2027, poster_url: null, wants }],
    reminders_sent: [],
  };
});
const answering = (answer: (endpoint: string) => Sent) => vi.fn(async ({ endpoint }: { endpoint: string }) => answer(endpoint));

it("tells both people on every device, and only once", async () => {
  const send = answering(() => "sent");
  expect(await sendReminders(db(), now, send)).toEqual({ sent: 2, failed: 0, already: 0, gone: 0 });
  expect(send).toHaveBeenCalledTimes(3);
  expect(await sendReminders(db(), now, send)).toEqual({ sent: 0, failed: 0, already: 2, gone: 0 });
  expect(send).toHaveBeenCalledTimes(3);
});
it("does not repeat itself when two runs overlap", async () => {
  const send = answering(() => "sent");
  const shared = db();
  await Promise.all([sendReminders(shared, now, send), sendReminders(shared, now, send)]);
  expect(send).toHaveBeenCalledTimes(3);
});
it("tries again next time when nobody could be told", async () => {
  expect(await sendReminders(db(), now, answering(() => "failed"))).toMatchObject({ sent: 0, failed: 2 });
  expect(await sendReminders(db(), now, answering(() => "sent"))).toMatchObject({ sent: 2, failed: 0 });
});
it("forgets a device that is gone, and still tells the other one", async () => {
  const send = answering((endpoint) => (endpoint.endsWith("a1") ? "gone" : "sent"));
  expect(await sendReminders(db(), now, send)).toEqual({ sent: 2, failed: 0, already: 0, gone: 1 });
  expect(tables.push_subscriptions.map((row) => row.endpoint)).toEqual(["https://fcm.googleapis.com/a2", "https://fcm.googleapis.com/b1"]);
});
it("says nothing to somebody who left the list", async () => {
  tables.list_members.pop();
  const send = answering(() => "sent");
  await sendReminders(db(), now, send);
  expect(send.mock.calls.some(([to]) => to.endpoint.endsWith("b1"))).toBe(false);
});
it("leaves out removed and finished titles", async () => {
  const send = answering(() => "sent");
  tables.titles[0].status = "finished";
  await sendReminders(db(), now, send);
  tables.titles[0] = { ...tables.titles[0], status: "want", deleted_at: "2027-03-01" };
  await sendReminders(db(), now, send);
  expect(send).not.toHaveBeenCalled();
});
