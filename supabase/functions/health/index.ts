// Supabase Edge Function: receives Apple Health numbers from the "Rep Crew Health Sync" Shortcut.
// Body (any field optional, names in any case): {key, steps, kcal, exm, rhr, sleep, weight, d}
//   steps  today's steps            kcal  today's active calories   exm  today's exercise minutes
//   rhr    today's resting heart rate (bpm)                         sleep last night's sleep
//   weight today's weight (lb)      d     date override, yyyy-MM-dd (defaults to today in Chicago)
// Sleep can arrive as hours, minutes or seconds; it's normalized to hours.
// The key is the per-person sync key shown in the app (Plan → Settings → Apple Health).
// Turn OFF "Verify JWT" for this function: the sync key is the credential.
import { createClient } from 'npm:@supabase/supabase-js@2';

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), {status, headers: {'content-type': 'application/json'}});
const num = (v: unknown) => {
  const s = String(Array.isArray(v) ? v[0] ?? '' : v ?? '').replace(/,/g, '');
  const n = parseFloat(s.replace(/[^\d.\-]/g, ' ').trim().split(/\s+/)[0]);
  return Number.isFinite(n) ? n : null;
};
// "7 hr 12 min", "7:12", 25920 (sec), 432 (min) or 7.2 (h) -> hours
const hours = (v: unknown) => {
  const s = String(Array.isArray(v) ? v[0] ?? '' : v ?? '').toLowerCase();
  const hm = s.match(/(\d+(?:\.\d+)?)\s*h(?:ou)?r?s?\D+(\d+)\s*m/);
  if (hm) return +hm[1] + +hm[2] / 60;
  const colon = s.match(/^\s*(\d+):(\d{2})/);
  if (colon) return +colon[1] + +colon[2] / 60;
  const n = num(v); if (n == null) return null;
  if (/min/.test(s)) return n / 60;
  if (/sec|\bs\b/.test(s)) return n / 3600;
  return n > 1440 ? n / 3600 : n > 24 ? n / 60 : n;
};

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({error: 'POST only'}, 405);
  const raw = await req.json().catch(() => null) as Record<string, unknown> | null;
  const b = raw ? Object.fromEntries(Object.entries(raw).map(([k, v]) => [k.trim().toLowerCase(), v])) : null;
  const key = String(b?.key ?? '').trim();
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(key)) return json({error: 'missing or bad key'}, 401);

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: t } = await sb.from('trackers').select('user_id').eq('data->>healthKey', key).maybeSingle();
  if (!t) return json({error: 'unknown key: open Apple Health in the app and copy the key again'}, 401);

  const chicago = new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date());
  const d = typeof b?.d === 'string' && /^\d{4}-\d\d-\d\d$/.test(b.d) ? b.d : chicago;
  const inRange = (v: number | null, lo: number, hi: number) => v != null && v >= lo && v <= hi ? v : null;
  const steps = inRange(num(b?.steps), 0, 150000), kcal = inRange(num(b?.kcal), 0, 10000), exm = inRange(num(b?.exm), 0, 1440);
  const rhr = inRange(num(b?.rhr), 25, 200), sleep = inRange(hours(b?.sleep), 0.25, 16), w = inRange(num(b?.weight), 60, 500);

  const { data: old } = await sb.from('health_daily').select('steps,kcal,exm,rhr,sleep,weight').eq('user_id', t.user_id).eq('d', d).maybeSingle();
  const keep = (v: number | null, o: unknown) => v != null ? v : (o ?? null);
  const row = {
    user_id: t.user_id, d,
    steps: keep(steps != null ? Math.round(steps) : null, old?.steps),
    kcal: keep(kcal != null ? Math.round(kcal) : null, old?.kcal),
    exm: keep(exm != null ? Math.round(exm) : null, old?.exm),
    rhr: keep(rhr != null ? Math.round(rhr) : null, old?.rhr),
    sleep: keep(sleep != null ? Math.round(sleep * 100) / 100 : null, old?.sleep),
    weight: keep(w != null ? Math.round(w * 10) / 10 : null, old?.weight),
    updated_at: new Date().toISOString()
  };
  const { error } = await sb.from('health_daily').upsert(row, {onConflict: 'user_id,d'});
  if (error) return json({error: error.message}, 500);
  const { user_id: _u, updated_at: _t, ...shown } = row;
  return json({ok: true, ...shown});
});
