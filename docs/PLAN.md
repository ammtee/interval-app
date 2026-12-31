# Plan

One phase per session or two. Do not start a phase until the one before it is approved. The app is useful from phase 6. Phases 7 to 10 add to it.

## Phase 0: Foundation
- [x] Next.js project created without overwriting these files
- [x] Type, lint, test and build commands work, including the database access test
- [x] Colours, type and spacing as tokens. Coolvetica loads from `public/fonts/`
- [x] First commit pushed to a private GitHub repository

## Phase 1: Every screen (no accounts, sample data only)
- [x] Shared parts: two bars, glass nav, facts row, poster, buttons, filters
- [x] Home, Browse, Title
- [x] **Owner compares those three with the pictures before the rest is built**
- [x] Wanted by both, Add, Finished, What fits tonight, Season
- [x] Swipe night and Watch together, working on one device with a pretend partner
- [x] Motion from `DESIGN.md`
- [x] Laptop layouts
- [x] See all, search, change and remove with undo
- [x] Empty, loading, error and missing-artwork states
- [x] Sign-in, invite, settings, public page, import review, receiving a video (designs only, at `/review`; each is built in its own phase)
- [x] **Owner approves on his Android phone**

Open questions, to settle before the screens they affect:
- The guide bans facts separated by commas, but pictures 04, 05 and 06 use them in list rows. Built as pictured, in one place (`rowFacts`). The owner still has to say which wins.
- On a nearly white poster, the approved fade leaves the title and "You both want this" hard to read. Settle with real posters in phase 3, perhaps with a stronger fade for bright ones only.

## Phase 2: Database and sign-in
- [x] Migration reviewed and applied, access rules tested on the real project
- [x] Google sign-in and sign-out
- [x] A list is created on first sign-in

## Phase 3: Real titles
- [x] TMDB and IGDB search
- [x] Import with a review screen for uncertain matches
- [x] **Owner confirms the uncertain ones**
- [x] IMDb and TMDB ratings, moods suggested, tint worked out
- [x] TMDB's logo in Settings, beside its notice

## Phase 4: Everyday use
- [x] Add, edit, finish, remove and undo. Duplicate warning
- [x] Browse filters, sorting, search
- [x] What fits tonight, with real data
- [x] Season progress
- [x] `0003_watched_together.sql` applied to the real project, and the live access test passes
- [ ] **Owner adds three titles on his phone, each in under 10 seconds**

## Phase 5: The two of you
- [x] Partner invite. "Her", "Him" or a name, chosen by each person
- [x] Want bars, wanted by both, live updates between two phones
- [x] Swipe night on two phones
- [x] Public view link: on, off and replace

- [x] `npm run prove:live` passes on the real project
- [x] Live on Vercel, brought forward from phase 6
- [x] Tried on two phones, and by a friend without an account

## Phase 6: Phone and launch
- [x] Install with the Pause icon, full screen, offline browsing
- [x] Release reminders and the daily job
- [x] Security headers, credits page
- [x] Keys added in Vercel, the daily job run once there, and a test reminder received
- [x] Installed on both phones

## Phase 7: Watch together
- [x] Shared clock, countdown and interval between two browsers
- [x] Tested there with a wrong clock, a dropped connection and a locked screen
- [x] `npm run together:live` passes on the real project
- [x] **Owner tries it on both phones: they reach zero together, and an interval stops both**

## Phase 8: Quality and portfolio
- [x] Accessibility and speed targets met
- [x] End-to-end tests for the main journeys, run on every push
- [x] README with screenshots, diagram and decisions
- [x] Secrets and font licence checked before the repository is made public

## Phase 9: Send it to her
- [ ] Connection test on both real networks. **Stop here if it is not good enough**
- [ ] Send a video file, then a browser tab from a laptop
- [ ] Receiving screen, interval, mic, data used

## Phase 10: Home screen widget
- [ ] Small Android companion app with the three widgets from picture 12

## Later
Where to stream. Urdu or Arabic.

## Decisions
Date, decision, reason:
- 2026-12-30: Design approved. Name Interval, Pause icon, always dark, glass bottom bar.
- 2026-12-30: IMDb ratings for the two of them only. Friends see TMDB's score.
- 2026-12-30: Pictures win over the guide for sizes, spacing, colours and layout. The exceptions are at the top of `DESIGN.md`, which now matches the pictures.
- 2026-12-30: TypeScript stays on 6.0, because Next's lint rules do not support 6.1 or later yet.
- 2026-12-30: The access test now exits with an error when a rule breaks, so `npm run check` stops.
- 2026-12-30: `/foundation` shows the tokens. `/` points to it until Home is built.
- 2026-12-30: Each person picks a label for the other and she, he or they: "She wants this". Phase 2 adds a column for it.
- 2026-12-30: The third fact on Title says Movie, Season or Game, as in the picture. Lengths read "2 h 49" everywhere.
- 2026-12-30: The search icon on Home searches the list, and offers to add when nothing matches.
- 2026-12-30: Browse shelves run from most titles to fewest. The newest match comes first on Home.
- 2026-12-30: `motion` added for the bottom bar, and later the poster, swipe and match. Next's own page transitions do not run on Android's back gesture.
- 2026-12-30: Phase 1 runs on sample titles in `src/lib/sample/`, in memory. `[...next]` stands in for screens part B builds. Delete it then.
- 2026-12-30: `node scripts/compare.mjs` puts each screen beside its picture, in `compare-output/`.
- 2026-12-30: What fits tonight: any one chosen mood is enough. A title with no known length, which includes every game, shows only when the time is Any.
- 2026-12-30: Season progress opens from an Episodes row on the title page, and has a season chooser under the episodes. Neither is in the pictures. Tapping the episode you are both at takes it back.
- 2026-12-30: Until phase 3, Add searches the pictured results and `data/seed.json`. Moods are guessed from the genre alone.
- 2026-12-30: The pretend partner is the dashed Test button on Swipe night and Watch together (`src/components/pretend/`). It is not part of the design. Delete it when live updates arrive.
- 2026-12-30: A swipe night uses the titles that were on screen when it was opened, 20 at most. Opened directly, it uses what you both want. It needs two titles or more.
- 2026-12-30: "Send it to her" opens a plain page saying it comes in phase 9.
- 2026-12-30: The growing poster is our own layer above the pages (`src/components/motion/poster-flight.tsx`), because the back gesture skips Next's transitions. If the browser draws its own back movement, ours stays out of the way.
- 2026-12-30: A title marked watched leaves its list when you return to that list, so the move is seen.
- 2026-12-30: A Settings icon sits beside search on Home. The owner asked for it, so Home differs from picture 01 there. Settings holds only what works so far: what you call the other person. The full design is at `/review/settings`, and each part joins in its phase.
- 2026-12-30: The owner passed phase 1, including the check on an Android phone.
- 2026-12-30: "Swipe to decide" is its own button on Home, under Watch tonight, and left the "You both want" page. The owner chose it from three places. It swipes the titles you both want, and shows only when there are two or more. Home and Wanted by both differ from pictures 01 and 04 there. Settings has a cog.
- 2026-12-30: The owner approved the laptop layouts, the undrawn screens and the empty, loading, error and offline states as drafted.
- 2026-12-30: Phase 2 corrected `0001_init.sql` before it was first applied: allowed addresses, one list each, `partner_pronoun`, `platforms`, `moods_suggested`, and `tint` in place of `poster_color`.
- 2026-12-30: Phase 2 saves the list itself and what you call the other person. Changes to titles are saved from phase 4, and swipe nights from phase 5. Until then the app says a change is not saved.
- 2026-12-30: `@supabase/supabase-js` and `@supabase/ssr` added for the database and sign-in, and `zod` to check what comes in.
- 2026-12-30: An empty Home has the usual top row, so Settings and signing out can be reached. The approved draft had none.
- 2026-12-30: `0001_init.sql` is applied to the real project. Never edit it again: add a new file. The live access test passes, and the owner has signed in with Google.
- 2026-12-30: Phase 3: only the owner's want bar is filled on imported titles. Any title with a `check` note is settled by him, even when the name and year match.
- 2026-12-30: The import script only writes files. Titles are saved from the review screen, signed in, under the normal access rules.
- 2026-12-30: TMDB's terms allow its details to be kept for 6 months, so `titles.details_at` is needed and phase 6's daily job must refresh old ones. IGDB's FAQ allows storing its data.
- 2026-12-30: A match is also sent to the owner when it has no artwork, or when a far better-known title has a similar name and the same year. "The Office" had matched an empty copy.
- 2026-12-30: The import review shows posters side by side, and more than one can be picked. The approved draft had none. It opens only on this computer, at `/import`.
- 2026-12-30: If he picks a different title from the one in the notes, its region and genre are suggested afresh.
- 2026-12-30: The import is done: 340 titles, 262 matched by rule and 78 picked by the owner. He left 9 out.
- 2026-12-30: Full-screen views use the poster without words, then the wide picture, then the poster. Home on a laptop uses the wide picture.
- 2026-12-30: Bright artwork is dimmed where words sit on it (`art-dim`), which settles the open question from phase 1. It multiplies, so dark artwork hardly changes. On the 262 rule-matched titles, names under 3:1 on a phone went from 75 to 0.
- 2026-12-30: Credits are in Settings now, not phase 6, because ratings and artwork already show.
- 2026-12-30: `npm run ratings` updates IMDb ratings. `npm run refresh` fetches details older than 5 months. Both are run by hand until phase 6's daily job.
- 2026-12-30: The live access test passes again after the import and `0002`.
- 2026-12-30: `sharp` added to read a poster's colour. Next already installed it.
- 2026-12-30: Pictures come from TMDB and IGDB in their own ready-made sizes (`src/lib/art/`), so Vercel's resizing allowance is not used.
- 2026-12-30: Until the other person joins, Season progress counts only you: "I watched episode 5", with the right bar empty. The owner chose it.
- 2026-12-30: Titles that are not out yet are left out of Home's pick, What fits tonight and Swipe night. "TBA" or a future year counts as not out. This year without a date does not.
- 2026-12-30: A new title has no IMDb rating until `npm run ratings`, or phase 6's daily job.
- 2026-12-30: Changes are saved through `POST /api/list`, not Server Actions, because Next sends those one at a time.
- 2026-12-30: Checked with all 340 titles at 360, 412 and 1280. A search takes about a second, and IGDB is the slower half.
- 2026-12-30: `0003` is on the real project, and the live access test passes with it.
- 2026-12-30: `/review` holds designs that need accounts, the database or streaming. Its buttons do nothing. Delete `src/app/review/` and `src/components/drafts/` before launch, as each design moves into its phase.
- 2026-12-30: Phase 5: "Swipe to decide" on Home joins the newest pile of the last 24 hours. The other person is told of a new pile if their app is open. The owner chose it.
- 2026-12-30: Friends never get finished titles, the list's name or a status. `0004` leaves them out in the database. The owner chose it.
- 2026-12-30: A match is known only once the server answers, so the card leaves first and the match then opens from where it was.
- 2026-12-30: The friends' page has TMDB's and IGDB's credits at the bottom, which the draft did not. Their terms ask for it.
- 2026-12-30: The pretend partner is gone from Swipe night. It stays on Watch together until phase 7.
- 2026-12-30: `0004` is on the real project. The live access test and `npm run prove:live` pass with it. A tap shows on the other phone in about 1.3 seconds.
- 2026-12-30: The app is live at interval-pearl.vercel.app, and the owner tried it with a second person on another device.
- 2026-12-30: Settings can remove the other person, and they can leave. The owner asked for it. It asks once more, and deletes that person's wants and episodes (`0005`), so the next person starts clean.
- 2026-12-30: Phase 5 is done. `0005` is on the real project, and the owner reports that everything works on the live site.
- 2026-12-30: Phase 6: reminders go out at 6 in the evening, Riyadh time. Credits have their own page. One small copy of every poster is kept for offline. The owner chose all three.
- 2026-12-30: `serwist`, `@serwist/cli` and `esbuild` added to build the service worker, and `web-push` to encrypt and sign reminders.
- 2026-12-30: The daily job uses Vercel Schedules, still in beta, because Vercel calls Cron Jobs legacy. `ARCHITECTURE.md` says how to go back.
- 2026-12-30: A year corrected by hand is kept when details are refreshed.
- 2026-12-30: Reminders need an exact date, and a series is announced once, for its first episode ever.
- 2026-12-30: `/review` and `/foundation` do not open on the live site. Only the phase 9 receiving drafts are left there.
- 2026-12-30: Phase 6 is done. The daily job ran on the live site, `npm run prove:live` passes, and the owner reports that everything works on the phones.
- 2026-12-30: In Vercel, redeploy only the newest deployment. Redeploying an older one after a merge put the old version back.
- 2026-12-31: Phase 7: closing Watch together leaves only your phone, and the last one out ends it. Forgotten sessions end by themselves. The other person is told while their app is open, without a notification. The owner approved all three.
- 2026-12-31: The browser asks the database for the time directly, which the owner approved. Everything else still goes through our own routes.
- 2026-12-31: Opening Watch together for another title while one is under way asks first. Coming back alone to a film under way offers "Start from the beginning". Neither is in the pictures.
- 2026-12-31: On Watch together, messages appear at the top beside the cross, because at the bottom they covered the main button.
- 2026-12-31: The pretend partner is deleted. On sample titles, a second window is the other person.
- 2026-12-31: On the real project, with one clock two minutes wrong: 0 ms apart at zero, 16 ms at most without a connection, right 20 ms after unlocking. An interval reaches the other phone in 0.8 seconds. `npm run prove:live` passes too.
- 2026-12-31: Phase 7 is done. The owner reports that both phones reach zero together, and an interval stops both.
- 2026-12-31: The choice "Send it to her" on Watch together, and its stand-in page, are hidden until phase 9. The space stays.
- 2026-12-31: `@axe-core/playwright`, `lighthouse` and `chrome-launcher` added, for tests and measuring only.
- 2026-12-31: Fields show an outline for the keyboard where there is a mouse or trackpad. On touch screens they look as drawn.
- 2026-12-31: Email sign-in is off in Supabase. The live tests need it on while they run.
- 2026-12-31: "Remove" on a title page uses a lighter red, readable on every tint. The owner chose it from three on real screens.
- 2026-12-31: Speed on a simulated phone with 340 titles: 94 to 98 on five pages, accessibility 100. Left open, all low: opening a poster pauses about 0.15 s on a slowed-down processor, `get_public_list` sends harmless details the page does not show, and whether a removed person keeps hearing the live channel for a while is not confirmed.
- 2026-12-31: Phase 8: a change on one phone was missed if the other was asking the server at that moment, so Watch together could be out of step for up to 10 seconds. Now it asks again. The reminders switch also ignored a tap in the first moment after Settings opened. Both have a test.
