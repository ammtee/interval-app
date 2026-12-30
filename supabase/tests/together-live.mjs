/*
 * Measures how far apart two phones are on the real project: npm run together:live
 * Needs .env.local, and Email sign-in turned on in Supabase while it runs. Makes two test people
 * and one test list, uses the built app in two real browsers, and deletes only those. One phone's
 * clock is two minutes wrong all the way through. Prints no key, token or address.
 */
import { spawn } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { gaps, recorded, recordScreen, worst, zeroGap } from "../../e2e/two-phones.ts";

const need = (name) => {
  if (process.env[name]) return process.env[name];
  console.error(`${name} is missing from .env.local`);
  process.exit(1);
};
const url = need("NEXT_PUBLIC_SUPABASE_URL");
const publishable = need("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
const options = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, need("SUPABASE_SECRET_KEY"), options);
const port = 3201;
const base = `http://localhost:${port}`;
const kept = "compare-output/together";
mkdirSync(kept, { recursive: true });

const limitMs = 250;
let failures = 0;
const ok = (name, passed, seen) => {
  if (!passed) failures += 1;
  console.log(`${passed ? "pass" : "FAIL"}  ${name}${seen === undefined ? "" : `: ${seen}`}`);
};
const must = ({ data, error }, doing) => {
  if (error) throw new Error(`${doing}: ${error.message}`);
  return data;
};
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (doing, test, ms = 30_000) => {
  for (const end = Date.now() + ms; Date.now() < end; await pause(100)) if (await test()) return;
  throw new Error(`Waited too long for: ${doing}`);
};

const stamp = randomUUID().slice(0, 6);
const emails = ["owner", "partner"].map((who) => `interval-prove-${who}-${stamp}@example.com`);
const ids = [];

/** Signs in the way the app does, so the same cookies can be given to a browser. */
async function person(email) {
  const password = randomBytes(24).toString("base64url");
  const { user } = must(await admin.auth.admin.createUser({ email, password, email_confirm: true }), "making a test person");
  ids.push(user.id);
  const jar = new Map();
  const client = createServerClient(url, publishable, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (changed) => { for (const { name, value } of changed) jar.set(name, value); },
    },
  });
  must(await client.auth.signInWithPassword({ email, password }), "signing in a test person");
  await until("the session cookies", () => jar.size > 0);
  return { db: client, cookies: [...jar].map(([name, value]) => ({ name, value, url: base })) };
}

let server;
let browser;
const started = Date.now();
try {
  must(await admin.from("allowed_people").insert(emails.map((email, i) => ({ email, role: i ? "editor" : "owner" }))), "allowing the test people");
  // The app itself must work without the secret key.
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], {
    stdio: "ignore", env: { ...process.env, SUPABASE_SECRET_KEY: "", INTERVAL_SAMPLE: "" },
  });
  const [owner, partner] = await Promise.all([
    ...emails.map(person),
    chromium.launch().then((made) => (browser = made)),
    until("the app to start", () => fetch(`${base}/sign-in`).then((r) => r.ok, () => false)),
  ]);
  if ((await fetch(`${base}/settings`, { redirect: "manual" })).status !== 307) {
    throw new Error("This is a sample build. Run it with npm run together:live.");
  }
  const list = must(await owner.db.rpc("open_list"), "opening the test list");
  const { token } = must(await owner.db.from("invites").insert({ list_id: list }).select("token").single(), "inviting");
  must(await partner.db.rpc("accept_invite", { invite_token: token }), "joining");
  const film = must(await owner.db.from("titles").insert({
    list_id: list, kind: "movie", region: "hollywood", genre: "Drama", title: `Test ${stamp}`, runtime_min: 100,
  }).select("id").single(), "adding a test title").id;

  const [mine, theirs] = await Promise.all([[owner, 0], [partner, 120_000]].map(async ([{ cookies }, wrongBy]) => {
    const context = await browser.newContext({ viewport: { width: 412, height: 892 }, serviceWorkers: "block" });
    await context.addCookies(cookies);
    await recordScreen(context, wrongBy);
    const page = await context.newPage();
    await page.goto(`${base}/title/${film}/together`);
    return { context, page };
  }));
  const phones = [mine, theirs];
  const says = ({ page }, words, timeout = 15_000) => page.getByText(words).first().waitFor({ timeout });
  const tap = ({ page }, name) => page.getByRole("button", { name }).last().click();
  const shown = () => Promise.all(phones.map(({ page }) => recorded(page)));
  const stops = () => Promise.all(phones.map(async ({ page }) => /\d:\d\d:\d\d/.exec(await page.getByText(/Pause your film at/).textContent())[0]));
  const compare = async (name, from, to, least) => {
    const found = gaps(...(await shown()), from, to);
    ok(name, found.length >= least && worst(found) < limitMs, `at most ${worst(found)} ms apart over ${found.length} seconds`);
  };

  console.log("One clock is two minutes wrong, all the way through");
  await Promise.all(phones.map((phone) => says(phone, "Get ready")));
  await tap(mine, "I’m ready");
  await until("the other bar", () => theirs.page.getByText(/’(s|re) ready$/).count());
  await tap(theirs, "I’m ready");
  await Promise.all(phones.map((phone) => says(phone, "You’re in step")));
  await pause(5000);
  const zero = zeroGap(...(await shown()));
  ok("both reach zero together", zero < limitMs, `${Math.round(zero)} ms apart`);
  await compare("the clocks run together", 0, Infinity, 4);

  const tapped = Date.now();
  await tap(theirs, "Take an interval");
  await says(mine, "Tea, snacks or a phone call");
  ok("an interval stops both", true, `${Date.now() - tapped} ms from the tap to the other phone`);
  await says(theirs, "Tea, snacks or a phone call");
  let [a, b] = await stops();
  ok("both are told the same time", a === b, `${a} and ${b}`);
  await Promise.all(phones.map(({ page }, i) => page.screenshot({ path: `${kept}/interval-${i + 1}.png` })));
  await tap(mine, "Start again together");
  await Promise.all(phones.map((phone) => says(phone, "Fingers on play")));
  await Promise.all(phones.map((phone) => says(phone, "You’re in step")));

  console.log("Then no connection for 20 seconds, and an interval that phone cannot hear of");
  const cut = Date.now();
  await theirs.context.setOffline(true);
  await pause(14_000);
  await compare("without a connection", cut, Date.now(), 12);
  await tap(mine, "Take an interval");
  await pause(20_000 - (Date.now() - cut));
  ok("CONTROL: it had not heard", (await theirs.page.getByText("Pause your film at").count()) === 0);
  const back = Date.now();
  await theirs.context.setOffline(false);
  await says(theirs, /Pause your film at/);
  const took = Date.now() - back;
  [a, b] = await stops();
  ok("then both are told the same time", a === b, `${a} and ${b}, ${took} ms after the connection came back`);

  console.log("Then a screen that is locked for 12 seconds");
  await tap(theirs, "Start again together");
  await Promise.all(phones.map((phone) => says(phone, "Fingers on play")));
  await Promise.all(phones.map((phone) => says(phone, "You’re in step")));
  await pause(1500);
  const line = await theirs.context.newCDPSession(theirs.page);
  await line.send("Debugger.enable");
  await line.send("Debugger.pause");
  const locked = Date.now();
  await pause(12_000);
  const opened = Date.now();
  await line.send("Debugger.resume");
  await pause(3000);
  const [ours, other] = await shown();
  ok("CONTROL: nothing ran while it was locked", !other.some(({ at }) => at > locked + 300 && at < opened));
  const first = other.find(({ at }) => at >= opened);
  const right = ours.findLast(({ at }) => at <= first.at + limitMs);
  ok("it is right again at once", first.time === right.time && first.at - opened < 1000, `${first.at - opened} ms after unlocking`);
  await compare("and stays right", opened + 1000, Infinity, 1);
} catch (error) {
  failures += 1;
  const secret = [publishable, process.env.SUPABASE_SECRET_KEY, new URL(url).host, ...emails];
  console.log(`STOPPED ${secret.reduce((text, word) => text.replaceAll(word, "[hidden]"), String(error.stack ?? error))}`);
} finally {
  await browser?.close();
  server?.kill();
  // Deleting a person deletes their list, and everything on it.
  for (const id of ids) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) { failures += 1; console.log(`A test person was not deleted: ${error.message}`); }
  }
  const { error } = await admin.from("allowed_people").delete().in("email", emails);
  if (error) { failures += 1; console.log(`Test addresses were not deleted: ${error.message}`); }
  console.log(`\nfailures ${failures}, in ${Math.round((Date.now() - started) / 1000)} seconds`);
  process.exit(failures ? 1 : 0);
}
