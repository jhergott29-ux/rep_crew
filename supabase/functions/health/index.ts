// Supabase Edge Function: receives Apple Health numbers from the "Rep Crew Health Sync" Shortcut.
// The Shortcut sends {key, d, steps, kcal, weight}. The key is the per-person sync key shown in
// the app (Plan → Settings → Apple Health); it only allows adding Health numbers to that account.
// Turn OFF "Verify JWT" for this function: the sync key is the credential.
import { createClient } from 'npm:@supabase/supabase-js@2';

const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), {status, headers: {'content-type': 'application/json'}});
const num = (v: unknown) => { const n = parseFloat(String(v ?? '').replace(/,/g, '').replace(/[^\d.\-]/g, ' ').trim().split(/\s+/)[0]); return Number.isFinite(n) ? n : null; };

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({error: 'POST only'}, 405);
  const raw = await req.json().catch(() => null) as Record<string, unknown> | null;
  // accept field names in any case ("Key", "Steps"...), since Shortcuts capitalizes easily
  const b = raw ? Object.fromEntries(Object.entries(raw).map(([k, v]) => [k.trim().toLowerCase(), v])) : null;
  const key = String(b?.key ?? '');
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(key)) return json({error: 'missing or bad key'}, 401);

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: t } = await sb.from('trackers').select('user_id').eq('data->>healthKey', key).maybeSingle();
  if (!t) return json({error: 'unknown key: open Apple Health in the app and copy the key again'}, 401);

  const chicago = new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date());
  const d = typeof b?.d === 'string' && /^\d{4}-\d\d-\d\d$/.test(b.d) ? b.d : chicago;
  const steps = num(b?.steps), kcal = num(b?.kcal), w = num(b?.weight);
  const weight = w != null && w > 60 && w < 500 ? Math.round(w * 10) / 10 : null;

  const { data: old } = await sb.from('health_daily').select('steps,kcal,weight').eq('user_id', t.user_id).eq('d', d).maybeSingle();
  const row = {
    user_id: t.user_id, d,
    steps: steps != null ? Math.round(steps) : old?.steps ?? null,
    kcal: kcal != null ? Math.round(kcal) : old?.kcal ?? null,
    weight: weight ?? old?.weight ?? null,
    updated_at: new Date().toISOString()
  };
  const { error } = await sb.from('health_daily').upsert(row, {onConflict: 'user_id,d'});
  if (error) return json({error: error.message}, 500);
  return json({ok: true, d, steps: row.steps, kcal: row.kcal, weight: row.weight});
});
