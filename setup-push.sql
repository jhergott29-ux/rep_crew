-- Rep Crew weigh-in reminders. Run in Supabase → SQL Editor. (The cron step is in the private
-- setup note, because it contains your secret; it is not stored in this public repo.)
create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null references auth.users on delete cascade,
  sub jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
create policy "own subs read"   on public.push_subs for select to authenticated using (auth.uid() = user_id);
create policy "own subs insert" on public.push_subs for insert to authenticated with check (auth.uid() = user_id);
create policy "own subs update" on public.push_subs for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own subs delete" on public.push_subs for delete to authenticated using (auth.uid() = user_id);
