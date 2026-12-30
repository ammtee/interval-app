/*
 * Tries to break the privacy promises on the real project: npm run prove:live
 * Needs .env.local, and Email sign-in turned on in Supabase while it runs. Makes two test people
 * and one test list, uses the built app in real browsers, and deletes only those. Nothing it
 * prints or keeps holds a key, token or link. The recordings go to compare-output/prove/.
 */
import { spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";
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

const port = 3200;
const base = `http://localhost:${port}`;
const kept = "compare-output/prove";
rmSync(kept, { recursive: true, force: true });
mkdirSync(kept, { recursive: true });

// ---------------------------------------------------------------- results

const secrets = new Set([publishable, process.env.SUPABASE_SECRET_KEY, new URL(url).host]);
/** Nothing is printed or written without going through here. */
const redact = (text) => {
  let clean = String(text);
  for (const secret of secrets) if (secret) clean = clean.replaceAll(secret, "[hidden]");
  return clean
    .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, "[token]")
    .replace(/sb_(secret|publishable)_[\w-]+/g, "[key]")
    .replace(/base64-[\w+/=-]{40,}/g, "[session]");
};
const lines = [];
const say = (text = "") => { const clean = redact(text); lines.push(clean); console.log(clean); };
let failures = 0;
const ok = (name, passed, seen) => {
  if (!passed) failures += 1;
  say(`${passed ? "pass" : "FAIL"}  ${name}${passed || seen === undefined ? "" : `\n      ${JSON.stringify(seen).slice(0, 900)}`}`);
};
const must = ({ data, error }, doing) => {
  if (error) throw new Error(`${doing}: ${error.message}`);
  return data;
};
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (doing, test, ms = 15_000) => {
  for (const end = Date.now() + ms; Date.now() < end; await pause(100)) {
    const found = await test();
    if (found) return found;
  }
  throw new Error(`Waited too long for: ${doing}`);
};

// ---------------------------------------------------------------- the test people

const stamp = randomUUID().slice(0, 6);
const people = {};
const emails = ["owner", "partner"].map((who) => `interval-prove-${who}-${stamp}@example.com`);

/** Signs in the way the app does, so the same cookies can be given to a browser. */
async function person(who, email) {
  const password = randomBytes(24).toString("base64url");
  const { user } = must(await admin.auth.admin.createUser({ email, password, email_confirm: true }), `making the test ${who}`);
  people[who] = { id: user.id };
  const jar = new Map();
  const client = createServerClient(url, publishable, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (changed) => { for (const { name, value } of changed) jar.set(name, value); },
    },
  });
  must(await client.auth.signInWithPassword({ email, password }), `signing in the test ${who}`);
  const db = createClient(url, publishable, options);
  must(await db.auth.signInWithPassword({ email, password }), `signing in the test ${who} again`);
  const cookies = await until("the session cookies", () => jar.size > 0 && [...jar]);
  people[who] = { id: user.id, db, cookies: cookies.map(([name, value]) => ({ name, value, url: base })) };
}

// ---------------------------------------------------------------- recording a browser

let browser;
/** A phone, and everything that reaches it: each reply with its headers, and each live message. */
async function phone(who, { width = 412 } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 892 }, baseURL: base });
  if (who) await context.addCookies(people[who].cookies);
  const got = [];
  const reading = new Set();
  context.on("page", (page) => {
    page.on("response", (response) => {
      const work = (async () => {
        const body = await response.body().then((buffer) => buffer.toString("utf8"), () => "");
        got.push({ way: "reply", url: response.url(), status: response.status(), headers: await response.allHeaders().catch(() => ({})), body });
      })();
      reading.add(work);
      void work.finally(() => reading.delete(work));
    });
    page.on("websocket", (socket) => {
      socket.on("framereceived", ({ payload }) => got.push({ way: "live", url: "live", body: String(payload) }));
      socket.on("framesent", ({ payload }) => got.push({ way: "sent", url: "live", body: String(payload) }));
    });
  });
  const page = await context.newPage();
  const settle = async (ms = 700) => { await pause(ms); await Promise.all(reading); };
  return { context, page, got, settle };
}
/** Next writes data inside scripts with escaped quotes. This makes every reply read the same. */
const plain = (text) => text.replace(/\\+"/g, '"');
const isScript = ({ url }) => /\.(js|css|woff2|svg|png|ico)(\?|$)/.test(url);
const save = (name, got) =>
  writeFileSync(`${kept}/${name}.txt`, got.filter((item) => !/\.(woff2|png)/.test(item.url))
    .map((item) => redact(`=== ${item.way} ${item.status ?? ""} ${item.url}\n${JSON.stringify(item.headers ?? {})}\n${isScript(item) ? `[script, ${item.body.length} characters]` : item.body}`)).join("\n\n"));

// ---------------------------------------------------------------- the marked titles

const mark = (word) => `${word}-${stamp}`;
const names = { one: `Alpha ${stamp}`, two: `Bravo ${stamp}`, three: `Charlie ${stamp}`, four: `Delta ${stamp}` };
const private_ = {
  "the note": mark("NOTE"), "a guess to check": mark("CHECK"), "the list's name": mark("LISTNAME"),
  "what the owner calls the partner": mark("LABELA"), "what the partner calls the owner": mark("LABELB"),
  "the owner's name": mark("PERSONA"), "the partner's name": mark("PERSONB"),
  "a finished title": mark("FINISHED"), "a removed title": mark("REMOVED"),
  "IMDb's number": `tt9${parseInt(stamp, 16) % 1e8}`, "IMDb's votes": String(700_000_000 + (parseInt(stamp, 16) % 1e8)),
};
const imdbRating = 9.3;
const fields =
  /"(note|checkNote|check_note|imdb\w*|wants?|progress|you|partner|addedBy|added_by|status|finished\w*|email|user_id|userId|display_name|label|list_name|listId|moods\w*|deleted\w*)"\s*:/gi;

async function fill() {
  must(await admin.from("allowed_people").insert(emails.map((email, i) => ({ email, role: i ? "editor" : "owner" }))), "allowing the test people");
  await Promise.all([person("owner", emails[0]), person("partner", emails[1])]);
  const { owner, partner } = people;
  const list = must(await owner.db.rpc("open_list"), "opening the test list");
  secrets.add(emails[0]).add(emails[1]);
  must(await owner.db.from("lists").update({ name: private_["the list's name"] }).eq("id", list), "naming the test list");
  await Promise.all([
    [owner, private_["the owner's name"], private_["what the owner calls the partner"]],
    [partner, private_["the partner's name"], private_["what the partner calls the owner"]],
  ].map(async ([{ db, id }, display_name, partner_label]) =>
    must(await db.from("profiles").update({ display_name, partner_label, partner_pronoun: "she" }).eq("id", id), "naming a test person")));
  const film = (title, more) => ({ list_id: list, kind: "movie", region: "hollywood", genre: "Drama", title, release_year: 2015, runtime_min: 100, tmdb_rating: 7.1, ...more });
  const rows = must(await owner.db.from("titles").insert([
    film(names.one, { note: private_["the note"], check_note: private_["a guess to check"], imdb_id: private_["IMDb's number"], imdb_rating: imdbRating, imdb_votes: Number(private_["IMDb's votes"]) }),
    film(names.two), film(names.three), film(names.four),
    film(private_["a finished title"], { status: "finished", finished_at: new Date().toISOString() }),
    film(private_["a removed title"], { deleted_at: new Date().toISOString() }),
    // PostgREST wants the same columns in every row.
  ].map((row) => ({ note: null, check_note: null, imdb_id: null, imdb_rating: null, imdb_votes: null, status: "want", finished_at: null, deleted_at: null, ...row }))).select("id, title"), "adding the test titles");
  const id = Object.fromEntries(rows.map((row) => [row.title, row.id]));
  must(await owner.db.rpc("set_progress", { target: id[names.one], season_no: 1, episode_no: 4 }), "setting progress");
  Object.assign(private_, {
    "the owner's id": owner.id, "the partner's id": partner.id, "the list's id": list, "a title's id": id[names.one],
    "the owner's address": emails[0], "the partner's address": emails[1],
  });
  return { list, id };
}
const found = (text) => Object.entries(private_).filter(([, value]) => text.includes(value)).map(([name]) => name);

// ---------------------------------------------------------------- joining, through the screens

async function join(world) {
  say("\nThe invite, through the screens");
  const { owner, partner } = people;
  const mine = await phone("owner");
  await mine.page.goto("/settings");
  await mine.page.getByRole("button", { name: "Send the invite" }).click();
  await mine.page.getByRole("button", { name: "Cancel the invite" }).waitFor();
  const { token } = must(await owner.db.from("invites").select("token").single(), "reading the invite");
  secrets.add(token);

  const theirs = await phone("partner");
  const asked = [];
  theirs.page.on("request", (request) => asked.push(`${request.url()} ${request.headers().referer ?? ""}`));
  await theirs.page.goto(`/invite#${token}`);
  await theirs.page.getByRole("button", { name: "Join with Google" }).click();
  await theirs.page.getByText(/You share this list now/).waitFor();
  ok("a signed-in partner joins with one tap", must(await partner.db.rpc("open_list"), "opening the shared list") === world.list);
  ok("the invite is in no address the server is asked for", asked.length > 3 && !asked.some((line) => line.includes(token)));
  const gone = await mine.page.getByRole("button", { name: /Send/ }).waitFor({ state: "detached", timeout: 8000 }).then(() => true, () => false);
  ok("the owner's open screen notices by itself", gone);
  await mine.page.screenshot({ path: `${kept}/settings-joined.png` });
  await Promise.all([mine.context.close(), theirs.context.close()]);
}

// ---------------------------------------------------------------- C. live updates

/** Milliseconds from a tap on one phone until the words on the other change. */
async function tapped(from, to, words) {
  const seen = to.page.getByRole("status").getByText(words, { exact: true }).first().waitFor({ timeout: 15_000 }).then(() => Date.now(), () => null);
  const start = Date.now();
  await from.page.getByRole("button", { name: "You want this" }).click();
  const at = await seen;
  return at && at - start;
}

async function live(world, meanwhile) {
  say("\nC. A tap on one phone shows on the other");
  const [mine, theirs] = await Promise.all([phone("owner"), phone("partner")]);
  const page = `/title/${world.id[names.four]}`;
  const listening = ({ got }) => until("the live connection", () => got.some(({ way, body }) => way === "live" && /Subscribed to PostgreSQL|"system"/.test(body)), 20_000);
  await Promise.all([mine.page.goto(page), theirs.page.goto(page)]);
  await Promise.all([listening(mine), listening(theirs)]);
  await pause(1500);

  const times = [await tapped(mine, theirs, "She wants this")];
  times.push(await tapped(theirs, mine, "You both want this"));
  times.push(await tapped(mine, theirs, "You want this"));
  ok("three taps, each seen on the other phone without a reload", times.every(Boolean), times);
  say(`      milliseconds from tap to the other screen: ${times.map((ms) => ms ?? "not measured").join(", ")}`);
  await theirs.page.screenshot({ path: `${kept}/live-partner.png` });

  // Twenty seconds without a connection. The rest of the proof goes on meanwhile.
  await theirs.context.setOffline(true);
  const away = pause(20_000);
  await mine.page.getByRole("button", { name: "You want this" }).click();
  const other = await meanwhile();
  await away;
  const before = await theirs.page.getByText("You both want this", { exact: true }).count();
  const start = Date.now();
  await theirs.context.setOffline(false);
  const back = await theirs.page.getByText("You both want this", { exact: true }).first().waitFor({ timeout: 15_000 }).then(() => Date.now() - start, () => null);
  ok("a tap missed while offline for 20 seconds arrives on coming back", before === 0 && back !== null, { before, back });
  if (back !== null) say(`      milliseconds after the connection came back: ${back}`);
  await Promise.all([mine.context.close(), theirs.context.close()]);
  return other;
}

// ---------------------------------------------------------------- A. the public page

async function friends(world) {
  const { owner } = people;
  const report = [];
  const check = (...args) => report.push(args);
  const mine = await phone("owner");
  const slugNow = async () => {
    const slug = must(await owner.db.from("lists").select("public_slug").eq("id", world.list).single(), "reading the link").public_slug;
    if (slug) secrets.add(slug);
    return slug;
  };
  await mine.page.goto("/settings");
  const toggle = mine.page.getByRole("switch", { name: /Link to view the list/ });
  await toggle.click();
  await mine.page.getByRole("button", { name: "Copy the link" }).waitFor();
  const slug = await slugNow();

  const friend = await phone(null);
  await friend.page.goto(`/s/${slug}`);
  await friend.page.getByText(names.one).first().waitFor();
  await friend.page.getByRole("button", { name: "Search this list" }).click();
  await friend.page.getByRole("searchbox").fill("alpha");
  await friend.settle(1200);
  await friend.page.screenshot({ path: `${kept}/friend.png` });
  const text = friend.got.map((item) => plain(`${item.url} ${JSON.stringify(item.headers)} ${item.body}`)).join("\n");
  const data = friend.got.filter((item) => !isScript(item)).map((item) => plain(item.body)).join("\n");
  check(`a friend opens the link without an account: 4 titles, ${friend.got.length} replies recorded`, Object.values(names).every((name) => data.includes(name)));
  check(`none of ${Object.keys(private_).length} marked private values is in any reply: page, data, scripts or headers`, found(text).length === 0, found(text));
  check("no private field name is in the page or its data", !data.match(fields), data.match(fields));
  check("IMDb's rating is not there", !new RegExp(`(?<![\\d.])${imdbRating}(?![\\d])`).test(data) && !/imdb/i.test(data));
  check("the friend's browser never talks to the database, and gets no cookie",
    !friend.got.some((item) => item.way !== "reply" || !item.url.startsWith(base) || item.headers["set-cookie"]), friend.got.filter((item) => !item.url.startsWith(base)).map(({ url }) => url));
  const page = friend.got.find((item) => item.url.includes("/s/"));
  check("the page is not stored, indexed, framed, or named to other sites",
    /no-store/.test(page.headers["cache-control"]) && /noindex/.test(page.headers["x-robots-tag"]) && page.headers["x-frame-options"] === "DENY" && page.headers["referrer-policy"] === "no-referrer", page.headers);
  save("A-friend", friend.got);

  // The same search must find things where they are allowed, or finding nothing means nothing.
  const app = await phone("owner");
  await app.page.goto(`/title/${world.id[names.one]}`);
  await app.page.getByText(private_["the note"]).first().waitFor();
  await app.settle();
  const appText = app.got.filter((item) => !isScript(item)).map((item) => plain(item.body)).join("\n");
  const inApp = found(appText);
  check("CONTROL: the same search finds them on the owner's own page",
    ["the note", "what the owner calls the partner", "a finished title", "a title's id", "the list's id"].every((name) => inApp.includes(name)) && /"imdbRating":9\.3/.test(appText) && appText.match(fields)?.length > 10, inApp);
  report.push([`      found there: ${inApp.join(", ")}, IMDb's rating, and ${new Set(appText.match(fields)).size} private field names`]);
  const all = JSON.stringify(must(await owner.db.from("titles").select("*, wants(*), progress(*)"), "reading as the owner"));
  check("CONTROL: the rest are in the database, as the owner reads it", ["a guess to check", "IMDb's number", "IMDb's votes", "the owner's id"].every((name) => found(all).includes(name)), found(all));
  await app.page.goto(`/s/${slug}`);
  await app.page.getByText(names.one).first().waitFor();
  await app.context.close();

  // Past the page, straight at the database, with the key that every browser has.
  const visitor = createClient(url, publishable, options);
  const tables = ["allowed_people", "profiles", "lists", "list_members", "invites", "titles", "wants", "progress", "watch_sessions", "swipe_rounds", "swipe_votes", "push_subscriptions", "reminders_sent"];
  const reads = await Promise.all(tables.map(async (table) => [table, await visitor.from(table).select("*")]));
  check(`a visitor is refused by all ${tables.length} tables`, reads.every(([, r]) => r.error?.code === "42501"), reads.filter(([, r]) => r.error?.code !== "42501").map(([table, r]) => [table, r.error?.code ?? r.data.length]));
  const row = must(await visitor.rpc("get_public_list", { slug }), "reading the public list");
  const allowed = "backdrop_url genre kind overview platforms poster_url region release_date release_label release_year runtime_min season_count title tint tmdb_rating trailer_key";
  check("asked directly, the public function gives 16 harmless columns", Object.keys(row[0]).sort().join() === allowed.split(" ").sort().join() && found(JSON.stringify(row)).length === 0, Object.keys(row[0]));
  const tricks = await Promise.all(["note", "imdb_rating", "title,wants(user_id)", "title,lists(name)", "title,added_by"].map((columns) => visitor.rpc("get_public_list", { slug }).select(columns)));
  check("asking it for more columns, or for joins, is refused", tricks.every((r) => r.error), tricks.map((r) => r.error?.code ?? r.data));
  const others = await Promise.all([
    visitor.rpc("open_list"), visitor.rpc("accept_invite", { invite_token: randomUUID() }), visitor.rpc("swipe_matches", { round: randomUUID() }),
    visitor.rpc("cast_swipe", { round: randomUUID(), title: world.id[names.one], says_yes: true }), visitor.rpc("set_progress", { target: world.id[names.one], season_no: 1, episode_no: 1 }),
  ]);
  check("the other functions are refused", others.every((r) => r.error?.code === "42501"), others.map((r) => r.error?.code ?? "allowed"));
  const routes = await Promise.all(["/api/list", "/api/swipe"].map((path) => fetch(base + path).then(async (r) => [path, r.status, await r.text()])));
  check("our own data addresses refuse a visitor", routes.every(([, status, body]) => status === 401 && found(body).length === 0), routes);
  const listen = (config) => new Promise((resolve) => {
    const heard = [];
    const timer = setTimeout(() => resolve({ joined: false, heard }), 6000);
    visitor.channel(`list:${world.list}`, { config }).subscribe((status, error) => {
      if (status === "SUBSCRIBED") { clearTimeout(timer); resolve({ joined: true, heard }); }
      else if (status !== "CLOSED") heard.push(error?.message ?? status);
    });
  });
  const closed = await listen({ private: true });
  await visitor.removeAllChannels();
  const open = await listen({ private: false });
  await visitor.removeAllChannels();
  check("a visitor cannot listen in, even knowing the list's id", !closed.joined && !open.joined && closed.heard.length > 0 && open.heard.length > 0, { closed, open });

  // Replaced, then off.
  await mine.page.getByRole("button", { name: "Replace it" }).click();
  await mine.page.getByText("There is a new link").waitFor();
  const second = await slugNow();
  const opens = async (end) => {
    const guest = await phone(null);
    await guest.page.goto(`/s/${end}`);
    const shows = await Promise.race([
      guest.page.getByText(names.one).first().waitFor().then(() => "titles"),
      guest.page.getByText("Nothing to see here").waitFor().then(() => "nothing"),
    ]);
    await guest.settle(200);
    const leaked = Object.values(names).some((name) => guest.got.some(({ body }) => body.includes(name)));
    await guest.context.close();
    return leaked ? "titles" : shows;
  };
  const replaced = await Promise.all([opens(slug), opens(second)]);
  check("after replacing, the old link shows nothing and the new one works", second !== slug && replaced.join() === "nothing,titles", replaced);
  await toggle.click();
  await mine.page.getByText("The link no longer works.").waitFor();
  const off = await Promise.all([opens(slug), opens(second)]);
  check("after turning it off, neither shows anything, on the very next load", off.join() === "nothing,nothing", off);
  await Promise.all([mine.context.close(), friend.context.close()]);
  return () => {
    say("\nA. The friends' link, signed out");
    for (const line of report) if (line.length === 1) say(line[0]); else ok(...line);
    say(`      all that a friend is sent about one title:\n      ${data.match(new RegExp(`\\{"title":"${names.one}"[^}]*\\}`))?.[0] ?? "(not found as one piece)"}`);
  };
}

// ---------------------------------------------------------------- B. swipe night

const pile = ["one", "two", "three"];
const isCard = "[data-card]:not([aria-hidden=true])";

async function answers(on, wanted) {
  for (const [index, yes] of wanted.entries()) {
    await on.page.locator(isCard).getByRole("heading", { name: names[pile[index]] }).first().waitFor();
    const saved = on.page.waitForResponse((r) => r.url().endsWith("/api/swipe") && r.request().method() === "POST");
    await on.page.getByRole("button", { name: yes ? "Yes" : "Not tonight", exact: true }).click();
    await saved;
    const keep = on.page.getByRole("button", { name: "Keep swiping" });
    if (await keep.isVisible()) await keep.click();
  }
}

/** One whole night on two fresh phones. Each starts from nothing, so nights can be compared. */
async function night(world, name, ownerSays, partnerSays, { together = false } = {}) {
  must(await people.owner.db.rpc("start_swipe", { list: world.list, titles: pile.map((key) => world.id[names[key]]) }), "starting a pile");
  const [mine, theirs] = await Promise.all([phone("owner"), phone("partner")]);
  const both = [mine, theirs];
  await Promise.all(both.map(async (one) => {
    await one.page.goto("/swipe");
    await one.page.getByText("3 titles left").waitFor();
    await until("the live connection", () => one.got.some(({ way, body }) => way === "live" && /Subscribed to PostgreSQL|"system"/.test(body)), 20_000);
  }));
  await pause(800);
  let match;
  if (together) {
    // The owner says yes first and carries on. The partner's yes then makes the match.
    await answers(mine, ownerSays);
    await answers(theirs, partnerSays.slice(0, 1));
    await theirs.page.getByRole("button", { name: "Yes", exact: true }).click();
    const title = (one) => one.page.getByRole("region", { name: "A match" }).getByRole("heading").textContent({ timeout: 10_000 }).catch(() => null);
    match = await Promise.all(both.map(title));
    await pause(900);
    await Promise.all([mine.page.screenshot({ path: `${kept}/match-owner.png` }), theirs.page.screenshot({ path: `${kept}/match-partner.png` })]);
  } else {
    await answers(theirs, partnerSays);
    await pause(400);
    await answers(mine, ownerSays);
  }
  await pause(600);
  // Closing the app and opening it again fetches everything anew.
  await Promise.all(both.map((one) => one.page.reload({ waitUntil: "load" })));
  await Promise.all(both.map((one) => one.settle(1500)));
  save(`B-${name}-owner`, mine.got);
  save(`B-${name}-partner`, theirs.got);
  await Promise.all(both.map((one) => one.context.close()));
  return { mine: mine.got, theirs: theirs.got, match };
}

/**
 * A page streams in, so its pieces can come in another order each time. This puts them in one
 * order, and leaves none out.
 */
function pieces(html) {
  const data = [];
  const rest = html.replace(/<script>self\.__next_f\.push\(\[1,"([\s\S]*?)"\]\)<\/script>/g, (_, piece) => { data.push(piece); return ""; });
  return [rest, ...data.join("").split("\\n").sort()].join("\n");
}

/** What a phone received, without the ids and times that differ from night to night. */
function comparable(got, world) {
  const known = new Map([...Object.entries(world.id).map(([title, id]) => [id, `<${title.split(" ")[0]}>`]), [people.owner.id, "<owner>"], [people.partner.id, "<partner>"], [world.list, "<list>"]]);
  return got.filter((item) => item.way !== "sent" && !isScript(item)).flatMap((item) => {
    if (item.way === "live" && /"heartbeat"|"phoenix"/.test(item.body)) return [];
    const body = plain(item.body)
      .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, (id) => known.get(id) ?? "<id>")
      .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, "<token>")
      .replace(/\d{4}-\d\d-\d\d[T ]\d\d:\d\d:\d\d(\.\d+)?(Z|[+-]\d\d:?\d\d)?/g, "<time>")
      .replace(/\b1[789]\d{11}\b/g, "<time>")
      // Next makes a random id for each page it draws, and ends it with v or m (app-render.js).
      .replace(/"[\w-]{21}([vm])"/g, '"<page id>$1"');
    const live = item.way === "live"
      ? body.replace(/"ref":\s*("[^"]*"|null|\d+)|"join_ref":\s*("[^"]*"|null|\d+)/g, '"ref":0').replace(/"ids":\s*\[[\d, ]*\]/g, '"ids":[]').replace(/"id":\s*\d+/g, '"id":0').replace(/^\["?\w*"?,"?\w*"?,/, "[")
      : body.startsWith("<!DOCTYPE") ? pieces(body) : body;
    return [`${item.way} ${item.status ?? ""} ${item.url.replace(/[?&]_rsc=[^&]*/, "").replace(base, "")} ${live}`];
  }).sort();
}
function difference(a, b) {
  const rest = [...b];
  const only = a.filter((line) => { const at = rest.indexOf(line); if (at < 0) return true; rest.splice(at, 1); return false; });
  if (only.length + rest.length === 0) return null;
  const [x = "", y = ""] = [only[0], rest[0]];
  let at = 0;
  while (at < x.length && x[at] === y[at]) at += 1;
  return { onlyFirst: only.length, onlySecond: rest.length, first: x.slice(Math.max(0, at - 160), at + 160), second: y.slice(Math.max(0, at - 160), at + 160) };
}

async function swiping(world) {
  say("\nB. Swipe night on two phones");
  const { owner, partner } = people;

  // Attack first: the partner, signed in, listens all evening. Once for the answers by name, and
  // once for everything there is, which also shows that listening works.
  const { access_token } = (await partner.db.auth.getSession()).data.session;
  const listener = (filter) => {
    const heard = [];
    const said = [];
    const client = createClient(url, publishable, { accessToken: async () => access_token });
    client.channel(`list:${world.list}`, { config: { private: true } })
      .on("postgres_changes", { event: "*", schema: "public", ...filter }, (message) => heard.push(message))
      .on("system", {}, ({ message }) => said.push(message))
      .subscribe();
    return { heard, said, stop: () => client.removeAllChannels() };
  };
  const [forAnswers, forAll] = [listener({ table: "swipe_votes" }), listener({})];
  await until("the listener", () => forAll.said.some((message) => /^Subscribed to PostgreSQL/.test(message)), 25_000);
  await pause(1000);

  const Y = true, N = false;
  const first = await night(world, "1", [Y, N, N], [N, Y, Y]);
  const second = await night(world, "2", [Y, N, N], [N, N, N]);
  const third = await night(world, "3", [Y, N, N], []);
  const fourth = await night(world, "4", [N, Y, Y], [N, N, N]);
  const last = await night(world, "5-match", [N, Y, N], [N, Y], { together: true });

  const [a, b, c] = [first, second, third].map(({ mine }) => comparable(mine, world));
  const swaps = difference(a, b);
  ok(`the partner answers no-yes-yes one night and no-no-no the next: the owner's phone receives the same ${a.length} messages`, swaps === null, swaps);
  const silent = difference(a, c);
  ok("and the same again when the partner has not answered at all", silent === null, silent);
  const [d, e] = [second, fourth].map(({ theirs }) => comparable(theirs, world));
  const reverse = difference(d, e);
  ok(`the other way round, the owner's opposite answers leave the partner's ${d.length} messages the same`, reverse === null, reverse);
  const own = difference(comparable(first.theirs, world), d);
  ok("CONTROL: the comparison does see a change of answers on the phone that gave them", own !== null);

  const reply = (got) => redact(plain(got.filter((item) => item.way === "reply" && item.url.endsWith("/api/swipe") && item.body.includes('"round"')).at(-1)?.body ?? "none"));
  const readable = (text) => Object.entries(world.id).reduce((now, [title, id]) => now.replaceAll(id, title.split(" ")[0]), text).replace(/"id":"[^"]*",?/, "").replace(/"startedAt":\d+,?/, "");
  say(`      what the owner's phone is told, partner no-yes-yes: ${readable(reply(first.mine))}`);
  say(`      what the owner's phone is told, partner no-no-no:   ${readable(reply(second.mine))}`);

  // Then every way of asking the database.
  const round = must(await owner.db.from("swipe_rounds").select("id").order("created_at", { ascending: false }).limit(1).single(), "reading the pile").id;
  const really = must(await admin.from("swipe_votes").select("user_id, swipe_rounds!inner(list_id)").eq("swipe_rounds.list_id", world.list), "counting the real answers");
  const ofOwner = really.filter((vote) => vote.user_id === owner.id).length;
  ok(`CONTROL: the owner's ${ofOwner} answers are in the database`, ofOwner === 15, ofOwner);
  const votes = await partner.db.from("swipe_votes").select("*");
  ok("the partner, reading the answers table, gets only their own", votes.data?.length > 0 && votes.data.every((vote) => vote.user_id === partner.id), votes);
  const count = await partner.db.from("swipe_votes").select("*", { count: "exact", head: true }).eq("user_id", owner.id);
  ok("counting the owner's answers gives none", count.count === 0, count);
  const joins = await Promise.all([
    partner.db.from("swipe_rounds").select("id, swipe_votes(user_id, yes)"),
    partner.db.from("titles").select("id, swipe_votes(user_id, yes)"),
  ]);
  ok("joining to them from piles or titles gives none", joins.every((r) => !JSON.stringify(r.data ?? "").includes(owner.id)), joins.map((r) => r.error?.message));
  const forged = await partner.db.from("swipe_votes").insert({ round_id: round, title_id: world.id[names.three], user_id: owner.id, yes: true });
  ok("answering in the owner's name is refused", Boolean(forged.error), forged);
  const tables = [...new Set(forAll.heard.map(({ table }) => table))];
  const begun = forAll.heard.filter(({ table, eventType }) => table === "swipe_rounds" && eventType === "INSERT").length;
  ok("CONTROL: listening to everything, the partner hears all 5 piles begin", begun === 5, { begun, tables });
  ok("and hears of no answer, their own included", !tables.includes("swipe_votes"), tables);
  ok("listening for the answers by name brings nothing either", forAnswers.heard.length === 0, forAnswers.heard);
  say(`      asked for them by name, the live service says: ${[...new Set(forAnswers.said)].join(" | ").slice(0, 220) || "(nothing)"}`);
  await Promise.all([forAnswers.stop(), forAll.stop()]);

  // And a match.
  ok("when both say yes, both phones show that title", last.match.every((title) => title === names.two), last.match);
  const matched = JSON.parse(plain(last.mine.filter((item) => item.way === "reply" && item.body.includes('"matched"') && item.url.endsWith("/api/swipe")).at(-1).body)).round.matched;
  ok("and are told of that one title only", matched.length === 1 && matched[0] === world.id[names.two], matched.length);
  const between = last.mine.concat(last.theirs).filter((item) => item.way !== "reply" && /match"?[,\s]*\{/.test(item.body)).map((item) => item.body);
  ok("the message between the phones names no title", between.length > 0 && !between.some((body) => Object.values(world.id).some((id) => body.includes(id))), between);
  say(`      that message: ${between.at(-1)?.replace(world.list, "<list>").replace(/[^\x20-\x7e]/g, "")}`);
}

// ---------------------------------------------------------------- removed from the list

async function removing(world) {
  say("\nRemoving the other person, through the screens");
  const { partner } = people;
  const wanted = must(await admin.from("wants").upsert({ title_id: world.id[names.one], user_id: partner.id }).select(), "a want of the partner's");
  const [mine, theirs] = await Promise.all([phone("owner"), phone("partner")]);
  await Promise.all([mine.page.goto("/settings"), theirs.page.goto("/browse")]);
  await until("the partner's live connection", () => theirs.got.some(({ way, body }) => way === "live" && /Subscribed to PostgreSQL/.test(body)), 20_000);
  await pause(1500);
  await mine.page.getByRole("button", { name: /from this list/ }).click();
  await mine.page.getByRole("button", { name: /^Remove \w+$/ }).click();
  const [closed, offered] = await Promise.all([
    theirs.page.getByText("Open your invite").waitFor({ timeout: 10_000 }).then(() => true, () => false),
    mine.page.getByRole("button", { name: "Send the invite" }).waitFor({ timeout: 10_000 }).then(() => true, () => false),
  ]);
  ok("the removed person's open app closes the list by itself", closed);
  ok("the owner can invite somebody again", offered);
  const reads = await Promise.all(["titles", "wants", "progress", "lists", "list_members", "swipe_rounds"].map((table) => partner.db.from(table).select("*")));
  ok("asked directly, the database gives the removed person nothing", reads.every((r) => r.data?.length === 0), reads.map((r) => r.error?.code ?? r.data.length));
  const rest = must(await admin.from("wants").select("title_id").eq("user_id", partner.id), "looking for wants left behind");
  ok("their wants are gone", wanted.length === 1 && rest.length === 0, rest.length);
  await Promise.all([mine.context.close(), theirs.context.close()]);
}

// ---------------------------------------------------------------- the run

const started = Date.now();
let server;
try {
  // The app itself must work without the secret key.
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], {
    stdio: "ignore", env: { ...process.env, SUPABASE_SECRET_KEY: "", INTERVAL_SAMPLE: "" },
  });
  const [world] = await Promise.all([
    fill(),
    until("the app to start", () => fetch(`${base}/sign-in`).then((r) => r.ok, () => false), 30_000),
    chromium.launch().then((made) => (browser = made)),
  ]);
  const home = await fetch(`${base}/settings`, { redirect: "manual" });
  if (home.status !== 307) throw new Error("This is a sample build. Run it with npm run prove:live.");
  await join(world);
  // "node ... prove-live.mjs swipe" repeats only that part, while working on it.
  if (process.argv[2] !== "swipe") (await live(world, () => friends(world)))();
  await swiping(world);
  await removing(world);
} catch (error) {
  failures += 1;
  say(`STOPPED ${error.stack ?? error}`);
} finally {
  await browser?.close();
  server?.kill();
  // Deleting a person deletes their list, and everything on it.
  for (const { id } of Object.values(people)) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) { failures += 1; say(`A test person was not deleted: ${error.message}`); }
  }
  const { error } = await admin.from("allowed_people").delete().in("email", emails);
  if (error) { failures += 1; say(`Test addresses were not deleted: ${error.message}`); }
  say(`\nfailures ${failures}, in ${Math.round((Date.now() - started) / 1000)} seconds`);
  writeFileSync(`${kept}/results.txt`, lines.join("\n"));
  process.exit(failures ? 1 : 0);
}
