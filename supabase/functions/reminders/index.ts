// Supabase Edge Function: Rep Crew reminders.
// pg_cron calls it every :00 and :30. It works out the time in Chicago and sends whichever
// reminder is due, to each person who turned it on and still needs it today:
//   6:30 AM every day        weigh-in   (skipped once today's weight is logged)
//   5:30 PM Mon–Fri, 8 AM Sat–Sun  workout  (only on planned workout days; skips away and done days)
//   10 PM every day          journal    (only with journaling on; skipped once it's checked off)
// Secrets (Edge Functions → Secrets): VAPID_PUBLIC, VAPID_PRIVATE, CRON_SECRET.
// Test a single reminder now: add ?force=weigh, ?force=workout or ?force=journal to the URL.
import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'npm:@supabase/supabase-js@2';

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), {status, headers: {'content-type': 'application/json'}});
type Kind = 'weigh' | 'workout' | 'journal';

Deno.serve(async (req) => {
  if (req.headers.get('x-cron-secret') !== Deno.env.get('CRON_SECRET')) return json({error: 'unauthorized'}, 401);
  const force = new URL(req.url).searchParams.get('force') as Kind | null;

  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23'})
    .formatToParts(new Date()).map(x => [x.type, x.value]));
  const today = `${p.year}-${p.month}-${p.day}`;
  let h = Number(p.hour), m = Number(p.minute);
  m = m < 15 ? 0 : m < 45 ? 30 : 60; if (m === 60) { m = 0; h = (h + 1) % 24; }
  const slot = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const weekend = p.weekday === 'Sat' || p.weekday === 'Sun';
  const kind: Kind | null = force ?? (slot === '06:30' ? 'weigh' : slot === '22:00' ? 'journal' : (slot === '08:00' && weekend) || (slot === '17:30' && !weekend) ? 'workout' : null);
  if (!kind) return json({skipped: 'nothing due', slot, today});

  webpush.setVapidDetails('https://jhergott29-ux.github.io/rep_crew/', Deno.env.get('VAPID_PUBLIC')!, Deno.env.get('VAPID_PRIVATE')!);
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: subs, error } = await sb.from('push_subs').select('endpoint,user_id,sub');
  if (error) return json({error: error.message}, 500);

  const cache = new Map<string, any>();
  const tracker = async (uid: string) => {
    if (!cache.has(uid)) { const { data } = await sb.from('trackers').select('data').eq('user_id', uid).maybeSingle(); cache.set(uid, data?.data ?? {}); }
    return cache.get(uid);
  };
  let sent = 0, skipped = 0, removed = 0;
  for (const s of subs ?? []) {
    const d = await tracker(s.user_id), on = d.notif ?? {};
    let msg: {title: string, body: string, url: string} | null = null;
    if (kind === 'weigh') {
      if (on.weigh !== false && (force || !(d.weights ?? []).some((w: {d: string}) => w.d === today)))
        msg = {title: 'Weigh-in', body: 'Step on the scale before breakfast, then tap to log it.', url: './?weighin=1'};
    } else if (kind === 'workout') {
      const plan = ((d.trainDays ?? []) as [string, string][]).find(t => t[0] === today);
      if (on.workout !== false && (force || (plan && !d.away?.[today] && !d.done?.[today])))
        msg = {title: 'Time to train', body: `${plan ? plan[1] : 'Your workout'} is on the plan today. Tap to start.`, url: './?go=workout'};
    } else if (kind === 'journal') {
      if (on.journal !== false && d.journal !== false && (force || !d.checks?.[today]?.journal))
        msg = {title: 'Journal', body: 'Two minutes before bed: how did today go?', url: './?go=journal'};
    }
    if (!msg) { skipped++; continue; }
    try { await webpush.sendNotification(s.sub, JSON.stringify(msg), {TTL: 2 * 3600, urgency: 'high'}); sent++; }
    catch (err) { const code = (err as {statusCode?: number}).statusCode; if (code === 404 || code === 410) { await sb.from('push_subs').delete().eq('endpoint', s.endpoint); removed++; } }
  }
  return json({kind, slot, today, sent, skipped, removed});
});
