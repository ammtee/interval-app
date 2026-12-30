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
src/app/s/[slug]/     public view page
src/app/sign-in/      signing in, with src/app/auth/callback/
src/app/invite/       accepting an invite
src/app/api/          search, scheduled jobs
src/components/       ui/ (basics) and feature folders
src/proxy.ts          keeps the session fresh, sends signed-out people to sign in
src/lib/              supabase/, list/, tmdb/, igdb/, imdb/, domain/ (pure logic, unit tested)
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

- Lists, wants, progress, sessions and swipe rounds use Supabase Postgres changes.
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

Test with two devices, one with its clock set two minutes wrong.

## Swipe night

`cast_swipe` returns true only when both have said yes. It never reveals a single yes or no. After a match, send "a match happened" on the private channel, and the other phone calls `swipe_matches`. Never show how the other person is voting, or anything that hints at it.

## Reminders

Web Push with VAPID keys. A daily job finds titles released today in Asia/Riyadh time that a person wants, checks `reminders_sent`, sends, then records it. Delete subscriptions the push service reports as gone. Vercel's free plan runs a job once a day at an approximate time, so say "today", never an exact hour.

## Send to the other person (phase 9)

- WebRTC, one to one. Handshake over the private channel.
- A file: play it in a `<video>` element and use `captureStream()`. A tab, on laptops: `getDisplayMedia` with audio.
- Not every browser or file type works. Detect support, and say what to do instead. MP4 with H.264 and AAC is safest. Many MKV files will not open.
- Start with a test on both real networks before building screens. Direct connections often fail between mobile networks, so a TURN relay is needed. The server issues relay credentials that expire within hours. Never put the relay key in the browser.
- Show the data used. Limit bitrate on mobile data.

## Scheduled job

Once a day, protected by `CRON_SECRET`: refresh dates and artwork for unreleased titles, update IMDb ratings, send reminders. Each step can fail without stopping the others. Supabase pauses free projects with too little activity. Ordinary use plus this job should help, but it is not a guarantee.

## Security

- Row level security on every table, tested for both people, a stranger and a visitor.
- `SUPABASE_SECRET_KEY` only in `npm run ratings`, `npm run refresh`, the scheduled job and the live access test, never in a request from a user.
- Invite links are single-use and expire after 7 days.
- Security headers and a content security policy, set in phase 6.
- Dependency updates and secret scanning turned on in GitHub.

## Credits page

- TMDB requires its approved logo, less prominent than ours, and this notice, from its terms as read on 2026-12-30: "This application uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB."
- TMDB's details may be kept for 6 months at most. `titles.details_at` says when they were fetched, and `npm run refresh` renews those older than 5 months.
- IMDb requires this line, as read on 2026-12-30: "Information courtesy of IMDb (https://www.imdb.com). Used with permission."
- Credit IGDB.
- The free services here are for personal, non-commercial use: no ads and no payments.
