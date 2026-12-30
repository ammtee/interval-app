# Interval

A private watchlist for two people: films, series, anime and games. It runs as an installed web app on two Android phones, and in the browser on a laptop.

**Live:** [interval-pearl.vercel.app](https://interval-pearl.vercel.app). Only the two people it was made for can sign in, so the pictures below show sample titles.

<p>
  <img src="docs/images/home.png" width="240" alt="Home: one full-screen pick for tonight">
  <img src="docs/images/browse.png" width="240" alt="Browse: shelves of posters by genre">
  <img src="docs/images/title.png" width="240" alt="A title page, with two bars that show who wants it">
</p>

## The problem

Two people who are often in different cities want to pick a film in under 30 seconds, then watch it at the same time. Watchlist apps are made for one person or for a crowd, so none of them answers "do we both want this?" or "where are we both up to?". The list is private, but friends should be able to browse it from a link without seeing anything personal.

## What it does

- **Swipe night:** both people swipe the same pile. An answer stays secret until both say yes.
- **Watch together:** both phones count down to the same moment, and an interval on one stops both. It shares a clock, not a video, so it works with any source.
- **Friends' link:** a read-only page that can be turned off or replaced at any time.
- **Offline:** the installed app opens and shows the list without a connection.
- **Reminders:** a notification on the day a title comes out.

## How it fits together

```mermaid
flowchart LR
  subgraph devices["Devices (not trusted)"]
    P["Two phones or laptops<br/>signed in with Google"]
    F["Friends<br/>a link, no account"]
  end
  subgraph vercel["Vercel"]
    N["Next.js<br/>pages and API routes"]
    J["Daily job, 18:00 Riyadh<br/>holds the only admin key"]
  end
  subgraph supabase["Supabase"]
    A["Sign-in"]
    D[("Postgres<br/>access rules on every table")]
    R["Realtime<br/>private channel per list"]
  end
  X["TMDB, IGDB, IMDb ratings file"]
  S["Push services"]

  P -->|"as the signed-in person"| N
  F -->|"as a stranger"| N
  P <-->|"what changed, never the data"| R
  P -->|"what time is it?"| D
  N --> A
  N -->|"as whoever asked"| D
  D --> R
  N --> X
  J --> D
  J --> X
  J --> S --> P
```

The app's server has no special power during a request. It passes on the identity of whoever asked, and Postgres decides. Only the daily job holds an admin key, and a lint rule stops any other route from importing it.

## Who can do what

| | The two people | A signed-in stranger | A friend with the link |
|---|---|---|---|
| See and edit the list | Yes | No | Titles still to watch, read only |
| Notes, wants, progress, IMDb ratings | Yes | No | Never sent |
| The other person's swipe answers | No, only a match | No | No |
| Invite or remove somebody | The owner only | No | No |

How that is held in place:

- **The rules are in the database.** Every table has row level security. A mistake in the interface cannot show somebody a row they may not read.
- **Sign-up is closed.** A database function refuses any address that is not on a short list before an account is made.
- **Invites are single use and last 7 days.** The token is in the part of the link after `#`, which browsers do not send, so it is not in server logs.
- **Friends read through one function** that returns chosen columns. There is no table access behind it.
- **Swipe answers cannot be asked for.** The database says only whether both said yes.

How it is tested:

- `npm run test:access` builds the schema in an in-memory Postgres and tries 121 things as each person, a stranger and a visitor. It runs on every push.
- `npm run prove:live` runs against the real project with throwaway accounts and tries to break the promises: reading a secret swipe, answering in the other person's name, and reading the list after being removed.

## Measured

| | Result |
|---|---|
| Lighthouse on a simulated phone, 340 titles | Performance 94 to 98 and accessibility 100, on five pages |
| Two devices reaching zero together, real project | 0 ms apart, with one clock set two minutes wrong |
| The same, with one device offline | 16 ms at most |
| An interval reaching the other device | About 0.8 s |
| Automated tests | 254 unit, 121 access, and 602 in a browser, across three screen widths |

Lighthouse numbers are the middle of three runs, with drawn artwork in place of real posters. The timing was measured between two browsers on one computer, then tried by hand on two phones.

## Trade-offs

| Choice | What it gains | What it costs |
|---|---|---|
| Web app, not native | One codebase, no app store, works on a laptop | No home screen widget, and a locked phone misses an interval until it is opened |
| Access rules in the database | One place to check, and it holds for any client | Logic in SQL is harder to read and needs its own tests |
| Sharing a clock, not a video | No bandwidth, no copyright problem, any source | Each person needs their own copy |
| The browser asks the database for the time directly | A shorter round trip, so a more exact clock | One exception to "everything goes through our server" |
| Live messages say what changed, not the new value | A lost or repeated message does no harm | One more request per change |
| Pages built ahead, with inline scripts allowed | Fast first paint | A weaker content security policy, since such pages cannot carry one-time codes |

## At a larger scale

This is built for one list of about 340 titles. For thousands of lists I would change these first:

1. **The daily job.** It works through everything in one function. I would split it into a queue with a job per title and per person, with retries and a dead-letter queue.
2. **Outside services.** IGDB allows 4 requests a second. The limiter lives in one server's memory, so it would move to a shared store, along with limits per person.
3. **The database.** Ten foreign keys have no index. With two people they gain nothing, so I left them out on purpose. I would add them, use a connection pooler, and test the access rules for speed as well as correctness.
4. **Environments.** Today there is a local sample mode and production. I would add staging, apply migrations from the pipeline, and describe the Vercel and Supabase settings as code.
5. **Seeing problems.** Errors go to Vercel's logs. I would add traces, alerts on the daily job and on slow queries, and targets for both.
6. **Recovery.** I would write down and rehearse restoring from a backup, with a target for how much may be lost.
7. **Terms.** TMDB, IGDB and IMDb data are free here because the use is personal. A public product needs paid agreements, and that would shape the budget before servers do.

## Run it

Needs Node 24. No account or key is needed for sample titles.

```bash
npm install
npm run dev:sample   # the app on sample titles
npm run check        # types, lint, unit tests, access tests
npm run test:e2e     # browser tests (once first: npx playwright install chromium)
npm run speed        # Lighthouse and frame times
```

The titles are set in Coolvetica, which I may not pass on. Without the file the app builds with Inter Tight, so it looks a little different from the pictures.

**Built with** Next.js, TypeScript, Tailwind CSS, Supabase, Serwist, Vitest and Playwright. More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

I designed the app, made the product and architecture decisions, and tested it on real phones. The code was written with Claude Code, an AI coding tool, which is why commits name it as co-author.

This application uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB. Game data comes from IGDB.
