# Rep Crew

Jack's training app: today's workout with 3D demos, a workout player with a running clock,
a calendar plan, an exercise library, and a progress page with goals and trends.
Static site on GitHub Pages; private backup in Supabase (sign in once with username + PIN).

## Files
- `index.html` the app
- `mannequin.js` 3D exercise figures (three.js), posed from the same keyframes as the 2D fallbacks
- `sw.js` service worker that shows reminder notifications
- `config.js` Supabase URL, publishable key and VAPID public key (all safe to be public)
- `setup.sql` original tables (trackers, board), `setup-push.sql` the push_subs table, `setup-health.sql` the health_daily table
- `supabase/functions/reminders/` edge function for the weigh-in (6:30 AM), workout (5:30 PM weekdays, 8 AM weekends) and journal (10 PM) reminders
- `supabase/functions/health/` receives steps, active calories and weight from the Apple Health Shortcut

The VAPID private key and cron secret live only in Supabase secrets, never in this repo.
