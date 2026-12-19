# Rep Crew

Jack's training app: today's workout with 3D demos, a workout player with a running clock,
a calendar plan, an exercise library, and a progress page with goals and trends.
Static site on GitHub Pages; private backup in Supabase (sign in once with username + PIN).

## Files
- `index.html` the app
- `mannequin.js` 3D exercise figures (three.js), posed from the same keyframes as the 2D fallbacks
- `sw.js` service worker that shows the weigh-in notification
- `config.js` Supabase URL, publishable key and VAPID public key (all safe to be public)
- `setup.sql` original tables (trackers, board), `setup-push.sql` the push_subs table
- `supabase/functions/weighin-push/` the edge function that sends the 6:30 AM reminder

The VAPID private key and cron secret live only in Supabase secrets, never in this repo.
