# Accounts and keys

Do this at the start of phase 2, except GitHub, which helps from phase 0. Dashboards change, so if a button has moved, ask Claude Code to check the current docs.

**Where keys go:** copy `.env.example` to `.env.local`, and type each value there yourself. Never paste one into a chat, a screenshot or GitHub.

## 1. GitHub (phase 0)
Create a repository called `interval`. Keep it **private** until phase 8, then check it for secrets before making it public for your portfolio.

## 2. Supabase: database and sign-in
1. Sign up at supabase.com and create a project on the free plan.
2. Pick the region closest to you both.
3. Save the database password in your password manager.
4. In Realtime settings, turn off public channel access.
5. From the API settings, copy the project URL, the publishable key and the secret key.

## 3. Google sign-in
1. In Google Cloud Console, create a project called `interval`.
2. Set up the consent screen as External. Add yourself and your partner as test users.
3. Create an OAuth client of type Web application.
4. In Supabase, open Authentication, then the Google provider. Copy the callback URL it shows into the client's authorised redirect URIs.
5. Paste the client ID and secret into that Supabase page. They do not go in `.env.local`.

## 4. TMDB: films and series
1. Create an account at themoviedb.org and confirm your email.
2. In account settings, open API and request a **Developer** key. Describe it as a personal, non-commercial watchlist.
3. Copy the **API Read Access Token**, the long one.

## 5. IGDB: games
TMDB has no games, so covers for those come from IGDB, which uses a Twitch account.
1. Create a Twitch account and turn on two-factor authentication.
2. At dev.twitch.tv, register an application. Use `http://localhost` as the redirect.
3. Copy the client ID, and generate a client secret.

## 6. Vercel: hosting (phase 6)
1. Sign up with GitHub on the Hobby plan, which is for personal, non-commercial use.
2. Import the `interval` repository.
3. Add the same variables from `.env.local` in the project's settings.
4. Add the live address to the allowed redirect URLs in Supabase.

## 7. Reminders (phase 6)
Claude Code can create the VAPID key pair with one command. Put both values in `.env.local` yourself, and in Vercel.

## 8. Video relay (phase 9 only)
Create a Cloudflare account and a TURN key under Realtime. Copy the key ID and token. Check the free allowance before you start, and set a usage alert if one is offered.

## IMDb
No account needed. The ratings come from a public file.

## Cost
Everything above can start free. A custom domain is optional and is the only thing you would normally pay for.
