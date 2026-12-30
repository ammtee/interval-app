# Architecture

```
Two phones or laptops  <---- video, phase 9 only (WebRTC) ---->  each other
        |
        v
Next.js on Vercel  ---- server only ---->  TMDB (films, series)
        |                                  IGDB (games)
        |                                  IMDb daily ratings file
        v
Supabase: Postgres + sign-in + live updates
```

## Decisions

| Decision | Why |
|---|---|
| Installable web app, not native | One codebase, no app store, works on Android and laptops |
| Supabase | Database, sign-in and live updates together. Access rules live in the database, so a front-end mistake cannot leak data |
| Google sign-in | Two people need one tap |
| Title details stored in our table | Browsing is fast, works offline and does not depend on TMDB being up |
| Visitors read through one database function | It returns only safe columns |
| Watch together shares a clock, not a video | Works with any source, costs nothing, and needs no access to it |
| Two people per list, enforced in the database | The whole design is two bars |

## Folders

```
src/app/(app)/        signed-in screens
src/app/s/[slug]/     the friends' page, for anybody with the link
src/app/sign-in/      signing in, with src/app/auth/callback/
src/app/invite/       accepting an invite
src/app/api/          search, the list, swipe night, watch together, scheduled jobs
src/components/       ui/ (basics) and feature folders
src/sw.ts             the service worker, built into public/sw.js after the app
src/proxy.ts          keeps the session fresh, sends signed-out people to sign in
src/lib/              supabase/, list/, invite/, public/, tmdb/, igdb/, imdb/, offline/, push/, daily/, domain/ (pure logic, unit tested)
scripts/              import and matching
supabase/             migrations and tests
```

## Data model

See `supabase/migrations/0001_init.sql`. Its rules are tested by `supabase/tests/access.mjs`, which imitates Supabase in memory. Run it again after any change, then `npm run test:access:live` once against the real project.

| Table | Holds |
|---|---|
| `allowed_people` | The two addresses that may sign up, and who gets a list. Filled in by hand in the dashboard |
| `profiles`, `lists`, `list_members`, `invites` | People and access |
| `titles` | The list, with details, moods, tint and ratings |
| `wants` | One row per person per title. Two rows means both |
| `progress` | Last episode watched, per person and season. Written only by `set_progress` and `watched_together` |
| `watch_sessions` | Lobby, playing, paused or ended, and the clock |
| `swipe_rounds`, `swipe_votes` | Swipe night. A person can read only their own votes |
| `push_subscriptions`, `reminders_sent` | Release reminders |

Functions: `only_allowed_people`, `open_list`, `accept_invite`, `get_public_list`, `set_progress`, `watched_together`, `start_session`, `control_session`, `server_time`, `start_swipe`, `cast_swipe`, `swipe_matches`.

## Signing in

1. A server action asks Supabase for Google's address, and Google returns to `/auth/callback` with a code to exchange for a session.
2. `only_allowed_people` runs before an account is made, and refuses any address that is not in `allowed_people`.
3. `open_list()` runs when the app opens. It returns the person's list. An owner without one gets one, and two tabs at once still make one. An editor without one is asked to open their invite.
4. The server trusts only `getClaims()`, which checks the token's signature.
5. `INTERVAL_SAMPLE=1` runs the app on sample titles and never reaches Supabase. Playwright sets it. For design checks: `npm run dev:sample`.

## The invite

1. The owner's Settings makes a link, `/invite#<token>`. Browsers never send the part after the `#`, so the token is in no server's log. It works once, for 7 days. Cancelling it deletes it.
2. "Join with Google" passes the token to the server, which keeps it for 10 minutes in a cookie the page's code cannot read. `/auth/callback` then calls `accept_invite`. Somebody already signed in joins at once.
3. The form is drawn once. Drawing it again while the page loads loses an early tap.

## Leaving, and being removed

1. Settings has "Remove her from this list" for the owner, and "Leave this list" for the other person. Both delete one row of `list_members`, which is what gives access. The access rules allow nobody else to.
2. `allowed_people` decides only who may make an account, and who gets a list. Taking an address out does not end access that somebody already has.
3. `0005_leaving.sql` then deletes that person's wants and episodes, and the pair's swipe piles. Titles they added stay.
4. Their open app hears of it, asks for the list again, is told `member: false`, and closes it. They can come back only with a new invite.

## Search and add

1. The browser calls `/api/search?q=`. The server checks the person is signed in, then asks TMDB and IGDB together.
2. If one service fails, results from the other still appear, with a small note.
3. On add, the server fetches full details, works out the tint, and saves one row.
4. A unique index stops the same title being added twice, even if both people tap at once.
5. Search waits 3 seconds at most for each service, then shows what the other found.
6. A title is known by its TMDB or IGDB number (`sourceKey`). Names are compared only for titles typed by hand.

## Saving changes

1. The screen shows what is saved with every waiting change laid over it (`src/lib/domain/change.ts`). A failure takes back only its own change. If adding a title fails, whatever was done to it goes too.
2. Each change says how things should end up ("wanted: yes", not "flip it"), and the phone chooses a new title's id. So sending one twice does no harm, and a dropped connection is tried once more by itself.
3. `src/components/list/use-saving.ts` sends changes to one title in order, and different titles side by side, to `POST /api/list`. It is a route because Next sends Server Actions one at a time, and because a browser can finish it after the app is closed.
4. The route refuses other sites, signed-out people and anything it does not know, then saves as the signed-in person, within the access rules.
5. "We watched episode 5" is `watched_together`, which moves nobody back. Tapping an episode and "Only me" are `set_progress`.
6. A day is a day in Asia/Riyadh, on the server and on every phone (`dayOf`).

## Importing the 345 titles

`scripts/import.ts` reads `data/seed.json`, searches by title, year and type, and writes `data/matches.json` with a confidence for each. Exact title and year match automatically. Everything else goes to a review screen that shows candidates side by side. Nothing uncertain is saved without the owner choosing.

## Ratings

- TMDB gives the `imdb_id` of a film or series. The rating comes from IMDb's own daily file, `title.ratings.tsv.gz`, at datasets.imdbws.com. Games have no IMDb rating here.
- Stream the file and keep only rows for titles we have. Never store the whole file, and never scrape IMDb pages. If this runs too long for a Vercel function, move it to a scheduled GitHub Action.
- The files are for personal, non-commercial use and carry a required credit line. Read the current terms at developer.imdb.com before phase 3.
- `get_public_list` returns `tmdb_rating` only. Keep it that way.

## Live updates

- Titles, wants, progress, members and new swipe piles use Supabase Postgres changes (`src/components/list/use-live.ts`).
- The browser's Supabase client only listens, and asks the time for Watch together. A message says which title to ask `GET /api/list` for again, never what to show, so a lost or repeated message does no harm.
- An answer that was asked for before one of your own changes was saved is thrown away and asked for again, so a bar never flickers back (`receive` in `src/lib/domain/change.ts`).
- A private channel named `list:<list id>` carries who is here, who is ready, "a match happened" and streaming handshakes. The migration limits it to list members. In Supabase, Realtime settings, turn off public channel access.
- With public access off, every channel must be private, including one that only listens for table changes. So use `list:<list id>` with `private: true` for those too.
- Access rules do not apply to deletions. Taking back a want sends its title id and person id to anyone signed in and listening. Only two people can sign in.
- On reconnecting, or when the app returns to the front, fetch again. Never assume every message arrived.

## Watch together: keeping two clocks in step

1. Measure the difference between the phone's clock and the server's: call `server_time()` five times, and use the reply with the shortest round trip.
2. `control_session(id, 'play')` sets `starts_at` four seconds ahead. Both phones count down to that moment, not from when a message arrives.
3. While playing, film time = `position_ms` + (server time now - `starts_at`). Before `starts_at`, show the countdown.
4. Pausing stores the exact position in the database. Both read the same number.
5. Keep the screen awake with the Wake Lock API, and measure the clock again when the app returns to the front.

6. The maths is in `src/lib/domain/clock.ts` and `session.ts`. The phone's clock is measured again every 5 minutes, and at once if it jumped or the phone slept, which shows as its two clocks disagreeing.
7. The browser asks Supabase for `server_time()` itself, not through Vercel, because a longer way round makes a less exact clock. It is the only thing it asks for directly.

How the two phones hear of each other:

1. `/api/together` joins, plays, pauses and ends, and always answers with the session as it is then. Each request says what the phone was showing, so a tap held up on a bad network cannot undo what came later.
2. "Here" and "ready" are presence on the private channel. They are gone when the phone is. Either phone may start the countdown when both are ready, and the second time does nothing.
3. A change is told on the channel and by the database. Each phone also asks every 10 seconds, because a lost connection can go unnoticed for about 25.
4. Closing the screen leaves only that phone. The last one out ends the session. A phone that is locked or lost its connection has not left, so a film under way ends only when the other one said it was leaving.
5. A forgotten session is over 30 minutes after the film's length, or after 6 hours if that is unknown. A lobby or an interval lasts 24 hours from when the session was opened.
6. An interval cannot reach a phone that is locked, offline, or showing another app. It catches up on coming back.

`e2e/in-step.spec.ts` measures the gap between two browsers on sample titles, and `npm run together:live` on the real project. To try it by hand without accounts: `npm run dev:sample` and two windows.

## Swipe night

`cast_swipe` returns true only when both have said yes. It never reveals a single yes or no. Never show how the other person is voting, or anything that hints at it.

1. `/api/swipe` starts a pile, saves an answer, and reads the newest pile with your own answers and the matches. The phone has no place to keep the other person's answers.
2. After a match, the phone sends "a match happened" on the private channel, naming no title. The other phone then asks for the matches.
3. The newest pile counts for both. Home opens it for 24 hours.
4. `swipe_votes` is not in live updates, and must never be added.
5. One limit, by design: after your yes without a match, you know the other person has not said yes so far. You cannot tell "no" from "not answered yet".

## The friends' page

1. `/s/<128 random bits>` asks the database as a stranger, through `get_public_list`, even when one of the two opens it. It is never cached, so turning the link off or replacing it works at once.
2. The function sends only titles still to watch, without ids, status or the list's name. `PublicTitle` then picks out what the page draws. Add nothing to either without asking the owner.
3. `npm run prove:live` tries to break these promises, and swipe night's, on the real project with test people. Run it after changing either.

## Speed

1. A shelf draws 6 posters, and the rest when somebody scrolls that way (`src/components/browse/use-shelf.tsx`). An empty space keeps its full length.
2. Browser code may import only types from a file that uses Zod. `e2e/loading.spec.ts` fails if Zod reaches the phone.
3. `npm run speed` measures with 340 made-up titles. Run it alone.
4. Without `public/fonts/coolvetica.woff2`, `next.config.ts` swaps in `src/app/without-coolvetica.ts` and titles use Inter Tight.

## Install and offline

1. `src/app/manifest.ts` makes it installable. `npm run build` builds the app, then Serwist builds `public/sw.js`, because its usual Next setup does not work with `cacheComponents`. Only the signed-in app registers the worker, and not in `npm run dev`.
2. The worker never saves pages, `/api/`, `/s/` or `/invite`. The app saves one copy of the list on the device (`src/lib/offline/saved-list.ts`).
3. With no connection, or no answer in 5 seconds, the worker opens `/offline` at the address that was asked for. That page is built ahead and holds nothing private. It reads the saved list and draws the usual screen. Screens that change the list say they need a connection.
4. One small copy of each poster is saved, not on mobile data or with data saver on. A missing picture gives way to the title or its colour.
5. Signing out, leaving, being removed and reaching the sign-in page all delete the saved list and pictures.
6. A new version waits until the app is closed, so an open screen never loses its files.

## Reminders

1. Web Push with VAPID keys. Settings asks for permission only when the switch is turned on. `/api/reminders` saves or removes the device as the signed-in person, and accepts only the addresses of known push services. The database refuses any other too (`0006`), and so does sending, so our server is never made to call another address. Signing out removes it.
2. The daily job tells each person about every unwatched title that either of them wants and that is out today in Riyadh (`src/lib/domain/reminders.ts`). If yesterday's run was missed, it says "came out yesterday".
3. The row in `reminders_sent` is written before sending, because a job can run twice at once. It is taken back if no device accepted the message.
4. Devices the push service reports as gone are deleted. A phone that is off for 6 hours is not told, because "today" would no longer be true.
5. Only an exact date counts, not "April 2027". For a series it is the first episode ever, not each new season.
6. "Send a test" in Settings goes to that person's own devices and records nothing. `npm run remind -- --day 2027-04-01` prints what would be said on a day, and sends nothing.

## Send to the other person (phase 9)

- WebRTC, one to one. Handshake over the private channel.
- A file: play it in a `<video>` element and use `captureStream()`. A tab, on laptops: `getDisplayMedia` with audio.
- Not every browser or file type works. Detect support, and say what to do instead. MP4 with H.264 and AAC is safest. Many MKV files will not open.
- Start with a test on both real networks before building screens. Direct connections often fail between mobile networks, so a TURN relay is needed. The server issues relay credentials that expire within hours. Never put the relay key in the browser.
- Show the data used. Limit bitrate on mobile data.

## Scheduled job

`/api/daily` runs at 6 in the evening, Riyadh time, protected by `CRON_SECRET`. The work is in `src/lib/daily/`, shared with the scripts.

1. Refresh titles that are not out yet, and at most 60 whose details are over 5 months old. A year corrected by hand is kept.
2. Send reminders.
3. Update IMDb ratings.

Each step can fail without stopping the others. The answer holds counts only, and is an error if anything failed, so Vercel shows it. It is safe to run again.

It uses Vercel Schedules (`vercel.json`), which is in beta and starts within about 15 minutes of the time. To go back to Cron Jobs, replace `schedules` with `"crons": [{ "path": "/api/daily", "schedule": "0 15 * * *" }]`, which is in UTC. The route stays the same.

Supabase pauses free projects with too little activity. Ordinary use plus this job should help, but it is not a guarantee.

## Security

- Row level security on every table, tested for both people, a stranger and a visitor.
- `SUPABASE_SECRET_KEY` only in `npm run ratings`, `npm run refresh`, `npm run remind`, the scheduled job and the live access test, never in a request from a user. A lint rule lets only `/api/daily` import `src/lib/supabase/admin.ts`. `npm run prove:live` uses it to make and delete its test people.
- Invite links are single-use and expire after 7 days.
- Headers are set in `next.config.ts`. The content security policy allows only this site, Supabase, and pictures from TMDB and IGDB. Inline scripts stay allowed, because pages built ahead cannot carry one-time codes. So never put raw HTML in a page.
- Camera, microphone and location are turned off. Phase 9 needs the microphone back.
- `/review`, `/foundation` and `/import` do not exist on the live site.
- `.github/workflows/check.yml` runs every check and the browser tests on each push, on sample titles, with no secrets. Dependabot suggests updates weekly. Turn on secret scanning in GitHub.

## Credits page

- `/credits`, opened from Settings. It needs signing in, because it names IMDb. The friends' page has its own credits, without IMDb.
- TMDB requires its approved logo, less prominent than ours, and this notice, from its terms as read on 2026-12-30: "This application uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB."
- TMDB's details may be kept for 6 months at most. `titles.details_at` says when they were fetched, and `npm run refresh` renews those older than 5 months.
- IMDb requires this line, as read on 2026-12-30: "Information courtesy of IMDb (https://www.imdb.com). Used with permission."
- Credit IGDB.
- The free services here are for personal, non-commercial use: no ads and no payments.
