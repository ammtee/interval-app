# Product brief

## The promise

Open the app, and in under 30 seconds the two of you have picked something for tonight, even when you are in different places.

## What makes it different

Watchlist apps are built for one person or for a crowd. Interval is built for two. Everything answers "do we both want this?" and "where are we both up to?".

## The two bars

The pause sign is also the two people. The **left bar is always the person holding the phone**, and the right bar is the other one. A filled bar means yes, ready, or watched, depending on the screen. Each person chooses what the other is called ("Her", "Him" or a name) and it is stored in `profiles.partner_label`. The design shows the owner's phone, so nothing may be hard-coded as "her".

## People

| Who | Can do |
|---|---|
| Owner (Muzammil) | Everything, plus the invite and the public link |
| Partner | Add, edit, finish, remove, undo, and every two-person feature. May leave the list. The owner may remove them |
| Visitor (friends with the link) | Browse and search. No account. Never sees notes, wants, progress, names or IMDb data |

A list has two people at most.

## Screens and features

Picture numbers refer to `design/screens/`.

**Home (01).** One full-screen pick with its artwork. "Watch tonight" opens the title. Shuffle changes the pick. The filter icon opens "What fits tonight?". "Swipe to decide" starts swipe night with the titles you both want. Below: a shelf of titles you both want. With no shared wants yet, pick from everything unwatched.

**Browse (02).** Movies, Seasons, Games. Region filter for the first two: All, Hollywood, Bollywood, Anime, International. Genre shelves that scroll sideways, numbered within each genre, written "Interstellar, 2014". Sort by recently added or IMDb rating. "See all" opens a grid.

**Title (03).** Artwork, title, four facts (IMDb, length, genre, year), trailer, "Watch together", "Mark watched", want bars, overview, private note, edit, remove with undo. Games say "Mark played", show platforms in place of length, and have no "Watch together" button.

**Wanted by both (04).** Every title with two filled bars.

**Add (05).** One search box for films, series and games. One tap adds a result with its details. Region, genre and moods are suggested and can be changed. Warns about duplicates, including finished ones. Manual entry for anything not found. The person adding wants it by default.

**Finished (06).** Watched and played titles, newest first. Can be moved back.

**What fits tonight? (07).** Time available, mood, lowest IMDb rating, only what you both want. The count and results update at once. "Pick one for us" chooses at random from the results. "Swipe" starts swipe night with them.
- A series counts by the length of one episode.
- A title without a rating shows only when the rating is "Any".

**Swipe night (08, 08b).** Both people swipe the same pile of up to 20 titles, at the same time or hours apart. Answers stay hidden until both say yes to the same title. Then both see the match. Buttons do the same as swiping.

**Season progress (09).** Two bars fill with each person's episodes.
- "We watched episode 5" moves both people. "Only me" moves one. Tapping an episode sets where you both are, so mistakes are easy to fix. Several episodes can be jumped at once.
- The number on the button is the next episode for whoever is behind.
- Progress is always entered by hand. The app never connects to, reads from or links to wherever the video is playing.
- Finishing the last episode offers to mark the series as finished.

**Watch together (10, 10b, 10c, 10d).** For two people in different places, each playing their own copy. The app shares a clock, not a video.
1. Both open the lobby. Each bar fills when that person taps ready.
2. A 3, 2, 1 countdown lands at the same moment on both phones.
3. The clock shows where the film should be. Anyone who falls behind skips to that time.
4. "Take an interval" pauses the clock for both, with the time to stop at. "Start again together" counts down again.

**Send it to her (11, 11b).** One person plays a video and the other watches it live. Built last.
- Laptop, in Chrome: a video file, or a browser tab. Android, in Chrome: a video file only.
- Say plainly in the app that streaming services such as Netflix show a black picture, and never try to get round that.
- The sender's screen must stay on. Warn before sending on mobile data.
- Nothing is recorded or stored on any server. The other person must accept before video starts.
- For videos the owner is allowed to share.

**Release reminders (12).** A notification on release day for titles either person wants. Off until the person turns it on from a button. Each title is announced once per person.

**Share.** A single-use partner invite that expires after 7 days. A public view link that can be turned off or replaced. The public page shows the TMDB score instead of IMDb.

**Phone.** Installs from Chrome with the Pause icon and opens full screen. The list can be browsed offline. Editing offline shows a clear message.

## Later

Home screen widget (12). It needs a small companion Android app, so it comes after the web app is live.

## Not in the plan

Reviews, comments, a social feed, recommendations by algorithm, streaming availability, several lists per person. Good ideas go in "Later" in `docs/PLAN.md`.

## Rules for the data

- Region and genre are the owner's own categories, not TMDB's. Suggest from TMDB, let him decide.
- Region guide: English-language titles go under Hollywood, Indian titles of any language under Bollywood, Japanese and Chinese animation under Anime, everything else under International.
- Genres for films and series: Action, Adventure, Comedy, Crime, Drama, True story, Mystery & thriller, Horror, Sci-fi, Fantasy, Romance, Family & animation, Sports.
- Genres for games: Action & adventure, Shooter, RPG, Story, Horror, Co-op & simulation, Sports & racing.
- Moods, up to three each: Funny, Cosy, Romantic, Tense, Scary, Epic, Thoughtful. Suggest from genre and TMDB keywords, mark them as suggested, and let either person change them.
- In `data/seed.json`, a `check` field explains a guess the owner should confirm. Kind `unsorted` means nobody has identified the title yet.

## How we know it worked

- Both people use it weekly without going back to the notes app.
- Adding a title takes under 10 seconds.
- Lighthouse on a phone: performance 90 or more, accessibility 95 or more.
