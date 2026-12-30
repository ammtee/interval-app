/*
 * The access rules on the real project: npm run test:access:live
 * Needs .env.local, and Email sign-in turned on in Supabase while it runs. Makes three test
 * people and one test list, and deletes only those. Never prints keys, tokens or passwords.
 */
import { randomBytes, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const need = (name) => {
  if (process.env[name]) return process.env[name];
  console.error(`${name} is missing from .env.local`);
  process.exit(1);
};
const url = need("NEXT_PUBLIC_SUPABASE_URL");
const publishable = need("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, need("SUPABASE_SECRET_KEY"), options);

let failures = 0;
const ok = (name, passed, seen) => {
  if (!passed) failures += 1;
  console.log(passed ? "pass" : "FAIL", name, passed ? "" : JSON.stringify(seen));
};
const must = ({ data, error }, doing) => {
  if (error) throw new Error(`${doing}: ${error.message}`);
  return data;
};
/** Refused outright, rather than merely finding nothing. */
const refused = ({ error }, words) => Boolean(error) && (!words || error.message.includes(words));

const stamp = randomUUID().slice(0, 8);
const emails = Object.fromEntries(
  ["owner", "partner", "stranger"].map((who) => [who, `interval-test-${who}-${stamp}@example.com`]),
);
const ids = {};
const clients = [];

async function person(who) {
  const password = randomBytes(24).toString("base64url");
  const { user } = must(
    await admin.auth.admin.createUser({ email: emails[who], password, email_confirm: true }),
    `making the test ${who}`,
  );
  ids[who] = user.id;
  const client = createClient(url, publishable, options);
  clients.push(client);
  must(await client.auth.signInWithPassword({ email: emails[who], password }), `signing in the test ${who}`);
  return client;
}

/**
 * Whether a channel lets this person in, and every reason it gave for not doing so. The first try
 * can fail while Supabase wakes up, and the client then tries again, so only the end counts.
 */
const join = (channel, waitMs) =>
  new Promise((resolve) => {
    const reasons = [];
    const timer = setTimeout(() => resolve({ joined: false, reasons }), waitMs);
    channel.subscribe((status, error) => {
      if (status === "SUBSCRIBED") {
        clearTimeout(timer);
        resolve({ joined: true, reasons });
      } else if (status !== "CLOSED") reasons.push(error?.message ?? status);
    });
  });
const keptOut = ({ joined, reasons }, words) => !joined && reasons.some((reason) => words.test(reason));

async function run() {
  must(
    await admin.from("allowed_people").insert([
      { email: emails.owner, role: "owner" },
      { email: emails.partner, role: "editor" },
      { email: emails.stranger, role: "editor" },
    ]),
    "allowing the test people",
  );
  const [owner, partner, stranger] = await Promise.all(["owner", "partner", "stranger"].map(person));
  // The stranger has an account, as if the sign-up check had been off that day.
  must(await admin.from("allowed_people").delete().eq("email", emails.stranger), "disallowing the stranger");
  const visitor = createClient(url, publishable, options);
  let r;

  // Sign-up
  // Asked in two ways, because Supabase can turn a test address away before it reaches the hook.
  const nobody = () => ({ email: `interval-test-nobody-${stamp}@example.com`, password: randomBytes(24).toString("base64url") });
  const made = await admin.auth.admin.createUser(nobody());
  if (made.data?.user) {
    must(await admin.auth.admin.deleteUser(made.data.user.id), "deleting the test nobody");
  }
  r = await visitor.auth.signUp(nobody());
  if (r.data?.user?.identities?.length) ids.nobody = r.data.user.id;
  if (ids.nobody) ok("an address that is not allowed cannot sign up", false, "an account was made. Is the hook on?");
  else if (refused(made, "private") || refused(r, "private")) ok("an address that is not allowed cannot sign up", true);
  else console.log("NOT SETTLED whether the sign-up hook is on. Supabase said:", r.error?.message);

  // Opening the list, from two tabs at once
  const tabs = await Promise.all([owner.rpc("open_list"), owner.rpc("open_list")]);
  const list = tabs[0].data;
  ok("owner gets one list from two tabs", list && tabs[1].data === list, tabs);
  r = await owner.from("lists").select("id");
  ok("only one list exists", r.data?.length === 1, r);
  r = await partner.rpc("open_list");
  ok("partner gets no spare list", !r.error && r.data === null, r);
  r = await stranger.rpc("open_list");
  ok("stranger gets no list", !r.error && r.data === null, r);
  ok("visitor cannot open a list", refused(await visitor.rpc("open_list")));
  ok("no list can be made directly", refused(await owner.from("lists").insert({ name: "Second" })));
  ok("allowed people are hidden", refused(await owner.from("allowed_people").select()));

  // Titles
  const add = (client, title) =>
    client.from("titles").insert({ list_id: list, kind: "movie", region: "hollywood", genre: "Drama", title, note: "secret" }).select("id").single();
  r = await add(owner, "Test one");
  const title = r.data?.id;
  ok("owner adds a title", title, r);
  r = await stranger.from("titles").select("id");
  ok("stranger sees no titles", r.data?.length === 0, r);
  ok("stranger cannot add", refused(await add(stranger, "No")));
  r = await stranger.from("titles").update({ title: "No" }).eq("id", title).select("id");
  ok("stranger cannot edit", r.data?.length === 0, r);
  ok("visitor cannot read titles", refused(await visitor.from("titles").select("id")));

  // The invite
  r = await owner.from("invites").insert({ list_id: list }).select("token").single();
  const token = r.data?.token;
  ok("owner invites", token, r.error);
  ok("stranger cannot invite", refused(await stranger.from("invites").insert({ list_id: list })));
  ok("own invite refused", refused(await owner.rpc("accept_invite", { invite_token: token }), "already on"));
  ok("visitor cannot accept", refused(await visitor.rpc("accept_invite", { invite_token: token })));
  r = await partner.rpc("accept_invite", { invite_token: token });
  ok("partner joins", r.data === list, r);
  ok("the invite works once", refused(await stranger.rpc("accept_invite", { invite_token: token })));
  r = await partner.rpc("open_list");
  ok("partner opens the shared list", r.data === list, r);

  // Two people on one list
  r = await partner.from("titles").select("id, note, wants(user_id), progress(season)");
  ok("partner reads the titles", r.data?.length === 1 && r.data[0].note === "secret", r);
  r = await owner.from("profiles").update({ partner_label: "Her", partner_pronoun: "she" }).eq("id", ids.owner).select("partner_pronoun");
  ok("own label and pronoun saved", r.data?.[0]?.partner_pronoun === "she", r);
  r = await owner.from("profiles").update({ partner_label: "No" }).eq("id", ids.partner).select("id");
  ok("cannot change the other profile", r.data?.length === 0, r);
  r = await stranger.from("profiles").select("id");
  ok("stranger sees only their own profile", r.data?.length === 1, r);
  r = await owner.rpc("set_progress", { target: title, season_no: 1, episode_no: 5, for_both: true });
  ok("progress for both", !r.error, r);
  ok("stranger cannot set progress", refused(await stranger.rpc("set_progress", { target: title, season_no: 1, episode_no: 1 })));

  must(await owner.rpc("set_progress", { target: title, season_no: 2, episode_no: 5 }), "putting the owner at episode 5");
  must(await partner.rpc("set_progress", { target: title, season_no: 2, episode_no: 2 }), "putting the partner at episode 2");
  r = await owner.rpc("watched_together", { target: title, season_no: 2, episode_no: 3 });
  const seen = await partner.from("progress").select("user_id, episode").eq("title_id", title).eq("season", 2);
  const at = (who) => seen.data?.find((row) => row.user_id === ids[who])?.episode;
  ok("watched together moves up whoever is behind, and nobody back", !r.error && at("owner") === 5 && at("partner") === 3, [r.error, seen]);
  const together = { target: title, season_no: 2, episode_no: 9 };
  ok("stranger cannot say what was watched", refused(await stranger.rpc("watched_together", together)));
  ok("visitor cannot say what was watched", refused(await visitor.rpc("watched_together", together)));

  // Swipe answers
  const second = must(await add(partner, "Test two"), "adding a second title").id;
  const round = must(await owner.rpc("start_swipe", { list, titles: [title, second] }), "starting a swipe night");
  r = await owner.rpc("cast_swipe", { round, title, says_yes: true });
  ok("one yes is no match", r.data === false, r);
  r = await partner.from("swipe_votes").select();
  ok("the other person's answers stay hidden", r.data?.length === 0, r);
  r = await partner.rpc("cast_swipe", { round, title, says_yes: true });
  ok("two yeses are a match", r.data === true, r);

  // The public link
  const slug = `test-${randomUUID()}`;
  must(await owner.from("titles").update({ status: "finished" }).eq("id", second), "finishing the second title");
  must(await owner.from("lists").update({ public_slug: slug }).eq("id", list), "sharing the test list");
  r = await visitor.rpc("get_public_list", { slug });
  const shown = JSON.stringify(r.data ?? "");
  ok("visitor sees what is still to watch, and nothing finished", r.data?.length === 1 && r.data[0].title === "Test one", r);
  ok("without notes, names, status or IMDb", r.data && !/secret|note|added_by|imdb|status|list_name/.test(shown), r);
  must(await owner.from("lists").update({ public_slug: null }).eq("id", list), "turning the link off");
  r = await visitor.rpc("get_public_list", { slug });
  ok("a link turned off shows nothing", r.data?.length === 0, r);

  // Live channels
  const channel = (client, config = { private: true }) => client.channel(`list:${list}`, { config });
  let heard;
  const change = new Promise((resolve) => (heard = resolve));
  const listening = channel(partner).on(
    "postgres_changes", { event: "INSERT", schema: "public", table: "wants" }, ({ new: row }) => heard(row),
  );
  const member = await join(listening, 25_000);
  ok("member joins the list's channel", member.joined, member);
  if (member.reasons.length) console.log("     after:", member.reasons.join(" | "));
  const [outsider, open] = await Promise.all([
    join(channel(stranger), 8_000), join(channel(visitor, { private: false }), 8_000),
  ]);
  ok("stranger is kept out of it", keptOut(outsider, /unauthori[sz]ed|permission/i), outsider);
  ok("public channels are off", keptOut(open, /private/i), open);
  await new Promise((resolve) => setTimeout(resolve, 3000)); // table changes start a moment after joining
  must(await owner.from("wants").insert({ title_id: title }), "wanting a title");
  const row = await Promise.race([change, new Promise((resolve) => setTimeout(resolve, 12_000))]);
  ok("a want on one phone reaches the other", row?.title_id === title, row ?? "nothing arrived");
}

try {
  await run();
} catch (error) {
  failures += 1;
  console.error("STOPPED", error.message);
} finally {
  await Promise.all(clients.map((client) => client.removeAllChannels()));
  // Deleting a person deletes their list, and everything on it.
  for (const id of Object.values(ids)) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) { failures += 1; console.error("A test person was not deleted:", error.message); }
  }
  const { error } = await admin.from("allowed_people").delete().in("email", Object.values(emails));
  if (error) { failures += 1; console.error("Test addresses were not deleted:", error.message); }
  console.log("failures", failures);
  process.exit(failures ? 1 : 0);
}
