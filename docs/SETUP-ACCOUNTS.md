# Accounts and keys

Do this at the start of phase 2, except GitHub, which helps from phase 0. Dashboards change, so if a button has moved, ask Claude Code to check the current docs.

**Where keys go:** copy `.env.example` to `.env.local`, and type each value there yourself. Never paste one into a chat, a screenshot or GitHub.

## 1. GitHub (phase 0)
Create a repository called `interval`. Keep it **private** until phase 8, then check it for secrets before making it public for your portfolio.

## 2. Supabase: database and sign-in
1. Sign up at supabase.com and create a project on the free plan.
2. Pick the region closest to you both.
3. Save the database password in your password manager.
4. If it offers these choices, keep **Data API** on and turn **Automatically expose new tables** off.
5. In Realtime, Settings, turn off **Allow public access**.
6. In Authentication, URL Configuration, set the Site URL to `http://localhost:3000` and add `http://localhost:3000/**` to the redirect URLs.
7. In Settings, API Keys, copy the publishable key (`sb_publishable_`) and the secret key (`sb_secret_`). The project URL is in the Connect window. Do not use the old `anon` and `service_role` keys.

## 3. Google sign-in
1. In Google Cloud Console, create a project called `interval`.
2. Open Google Auth Platform and set it up as External. Under Audience, add yourself and your partner as test users, and leave it in Testing.
3. Under Data Access, add `openid`, `userinfo.email` and `userinfo.profile`. Nothing else.
4. Under Clients, create one of type Web application. Add `http://localhost:3000` to the authorised JavaScript origins.
5. In Supabase, open Authentication, then the Google provider. Copy the callback URL it shows into the client's authorised redirect URIs.
6. Paste the client ID and secret into that Supabase page, turn Google on, and save. They do not go in `.env.local`.

### Only the two of you
Do this once the migration has been applied. Your addresses stay in Supabase and never go into Git.
1. In Table Editor, open `allowed_people` and add two rows, in small letters: your Google address as `owner`, and your partner's as `editor`.
2. In Authentication, Hooks, add a **Before User Created** hook. Choose Postgres, schema `public`, function `only_allowed_people`, and turn it on.
3. Run `npm run test:access:live`. It needs Email sign-in on, which is how a new project starts.
4. In Authentication, Sign In / Providers, turn Email off, so Google is the only way in. Turn it on again only to repeat the test, or for `npm run prove:live`.

To take somebody off the list later, use Settings in the app. Deleting their row in `allowed_people` only stops them making a new account.

## 4. TMDB: films and series
1. Create an account at themoviedb.org and confirm your email.
2. In account settings, open API and request a **Developer** key. Describe it as a personal, non-commercial watchlist.
3. Copy the **API Read Access Token**, the long one.

## 5. IGDB: games
TMDB has no games, so covers for those come from IGDB, which uses a Twitch account.
1. Create a Twitch account and turn on two-factor authentication.
2. At dev.twitch.tv, register an application. Use `http://localhost` as the redirect.
3. Copy the client ID, and generate a client secret.

## 6. Vercel: hosting (end of phase 5)
1. Sign up with GitHub on the Hobby plan, which is for personal, non-commercial use.
2. Import the `interval` repository.
3. Add the variables from `.env.local` in the project's settings. Section 7 says how to add `SUPABASE_SECRET_KEY` and the reminder keys. Set `NEXT_PUBLIC_SITE_URL` to the live address.
4. In Supabase, Authentication, URL Configuration, add the live address, ending in `/auth/callback`, to the redirect URLs, and make the live address the Site URL. Keep the `localhost` one.
5. In Google Auth Platform, add the live address to the client's JavaScript origins.

## 7. Reminders (phase 6)
1. In a terminal in the project folder, run `npx web-push generate-vapid-keys`. Do not paste the result in a chat.
2. In `.env.local`, fill in `NEXT_PUBLIC_VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`.
3. Set `VAPID_SUBJECT` to the live address, starting with `https://`.
4. Set `CRON_SECRET` to a long random password, letters and numbers only.
5. In Vercel, open the project, Settings, Environment Variables. Add those four and `SUPABASE_SECRET_KEY`, for **Production** only. Mark the private key and both secrets as Sensitive.
6. Deploy again. New variables count only from the next deployment.
7. Open Observability, Schedules, Production, choose the daily schedule and click **Run Schedule**. It should show as successful.

Keep the VAPID keys. If they change, reminders have to be turned on again on each device.

## 8. Video relay (phase 9 only)
Create a Cloudflare account and a TURN key under Realtime. Copy the key ID and token. Check the free allowance before you start, and set a usage alert if one is offered.

## IMDb
No account needed. The ratings come from a public file.

## Cost
Everything above can start free. A custom domain is optional and is the only thing you would normally pay for.
