# Plan

One phase per session or two. Do not start a phase until the one before it is approved. The app is useful from phase 6. Phases 7 to 10 add to it.

## Phase 0: Foundation
- [x] Next.js project created without overwriting these files
- [x] Type, lint, test and build commands work, including the database access test
- [x] Colours, type and spacing as tokens. Coolvetica loads from `public/fonts/`
- [ ] First commit pushed to a private GitHub repository

## Phase 1: Every screen (no accounts, sample data only)
- [ ] Shared parts: two bars, glass nav, facts row, poster, buttons, filters
- [ ] Home, Browse, Title
- [ ] **Owner compares those three with the pictures before the rest is built**
- [ ] Wanted by both, Add, Finished, What fits tonight, Season
- [ ] Swipe night and Watch together, working on one device with a pretend partner
- [ ] Motion from `DESIGN.md`
- [ ] Laptop layouts
- [ ] Empty, loading, error and missing-artwork states
- [ ] **Owner approves on his Android phone**

Open questions, to settle before the screens they affect:
- "She's ready" and "She wants this" cannot be built from `partner_label`. Add a she, he or they choice, or reword them?
- Title page: is the third fact labelled "Movie" (picture) or "Genre" (guide)?
- The guide bans facts separated by commas, but pictures 04, 05 and 06 use them in list rows.
- What does the search icon on Home search?
- Lengths: "2 h 49" or "2 h 24 min"?
- The guide says `titles.tint`, the database says `poster_color`.

## Phase 2: Database and sign-in
- [ ] Migration reviewed and applied, access rules tested on the real project
- [ ] Google sign-in and sign-out
- [ ] A list is created on first sign-in

## Phase 3: Real titles
- [ ] TMDB and IGDB search
- [ ] Import with a review screen for uncertain matches
- [ ] **Owner confirms the uncertain ones**
- [ ] IMDb and TMDB ratings, moods suggested, tint worked out

## Phase 4: Everyday use
- [ ] Add, edit, finish, remove and undo. Duplicate warning
- [ ] Browse filters, sorting, search
- [ ] What fits tonight, with real data
- [ ] Season progress

## Phase 5: The two of you
- [ ] Partner invite. "Her", "Him" or a name, chosen by each person
- [ ] Want bars, wanted by both, live updates between two phones
- [ ] Swipe night on two phones
- [ ] Public view link: on, off and replace

## Phase 6: Phone and launch
- [ ] Install with the Pause icon, full screen, offline browsing
- [ ] Release reminders and the daily job
- [ ] Security headers, credits page
- [ ] Live on Vercel, installed on both phones

## Phase 7: Watch together
- [ ] Shared clock, countdown, interval, on two phones
- [ ] Tested with a wrong phone clock, a dropped connection and a locked screen

## Phase 8: Quality and portfolio
- [ ] Accessibility and speed targets met
- [ ] End-to-end tests for the main journeys, run on every push
- [ ] README with screenshots, diagram and decisions
- [ ] Secrets and font licence checked before the repository is made public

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
