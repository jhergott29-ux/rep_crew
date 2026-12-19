// Supabase Edge Function: sends the 6:30 AM weigh-in reminder.
// Called by pg_cron at 11:30 and 12:30 UTC; it only sends when it's the 6 AM hour in Chicago,
// so the reminder stays at 6:30 local through daylight saving changes.
// Secrets (Edge Functions → Secrets): VAPID_PUBLIC, VAPID_PRIVATE, CRON_SECRET.
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), {status, headers: {'content-type': 'application/json'}});

Deno.serve(async (req) => {
  if (req.headers.get('x-cron-secret') !== Deno.env.get('CRON_SECRET')) return json({error: 'unauthorized'}, 401);
  const force = new URL(req.url).searchParams.get('force') === '1';
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23'})
    .formatToParts(new Date()).map(p => [p.type, p.value]));
  const today = `${parts.year}-${parts.month}-${parts.day}`;
  if (!force && Number(parts.hour) !== 6) return json({skipped: 'not 6 AM in Chicago', hour: parts.hour});

  webpush.setVapidDetails('https://jhergott29-ux.github.io/rep_crew/', Deno.env.get('VAPID_PUBLIC')!, Deno.env.get('VAPID_PRIVATE')!);
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: subs, error } = await sb.from('push_subs').select('endpoint,user_id,sub');
  if (error) return json({error: error.message}, 500);

  let sent = 0, skipped = 0, removed = 0;
  for (const s of subs ?? []) {
    if (!force) {
      const { data: t } = await sb.from('trackers').select('data').eq('user_id', s.user_id).maybeSingle();
      const ws = (t?.data?.weights ?? []) as {d: string}[];
      if (ws.some(w => w.d === today)) { skipped++; continue; }
    }
    try {
      await webpush.sendNotification(s.sub, JSON.stringify({title: 'Weigh-in', body: 'Step on the scale before breakfast, then tap to log it.', url: './?weighin=1'}), {TTL: 3 * 3600, urgency: 'high'});
      sent++;
    } catch (err) {
      const code = (err as {statusCode?: number}).statusCode;
      if (code === 404 || code === 410) { await sb.from('push_subs').delete().eq('endpoint', s.endpoint); removed++; }
    }
  }
  return json({today, sent, skipped, removed});
});
