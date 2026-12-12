# Rep Crew

Workout plans, streaks and a crew leaderboard. One static page (GitHub Pages) plus a free Supabase database.

## Setup (about 10 minutes, once)

1. **Supabase**: sign up free at supabase.com → New project (any name, save the DB password somewhere).
2. **SQL Editor** → New query → paste all of `setup.sql` → Run.
3. **Authentication → Sign In / Providers → Email**: turn **off** "Confirm email". (Usernames become `name@repcrew.app` behind the scenes; no emails are ever sent.)
4. **Project Settings → API**: copy the Project URL and the `anon` `public` key into `config.js`.
5. **GitHub**: Settings → Pages → Source: Deploy from a branch → `main` / root → Save. The app lives at `https://<you>.github.io/<repo>/`.

## Moving your old tracker data in
Old tracker → Settings → **Copy my data for Rep Crew**. Then in Rep Crew → Settings → **Import data** → paste.

## How scoring works
- **Streak**: planned workouts in a row with none missed. Rest days, away days and extra unplanned workouts don't count either way.
- **This week %**: planned workouts done ÷ planned workouts due so far this week. Everyone is measured against their own plan, so a 3-day beginner and a 6-day lifter are on equal footing.
- The leaderboard only ever sees username, level, streak and %. Weights, body stats and journal stay private (enforced by row-level security).

Note: a 4-digit PIN is fine for a friends' workout app, not for anything sensitive.
