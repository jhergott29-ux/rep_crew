-- Rep Crew Apple Health sync. Run in Supabase → SQL Editor.
create table if not exists public.health_daily (
  user_id uuid not null references auth.users on delete cascade,
  d date not null,
  steps int, kcal int, exm int, rhr int, sleep numeric(4,2), weight numeric(5,1),
  updated_at timestamptz not null default now(),
  primary key (user_id, d)
);
alter table public.health_daily add column if not exists exm int;
alter table public.health_daily add column if not exists rhr int;
alter table public.health_daily add column if not exists sleep numeric(4,2);
alter table public.health_daily enable row level security;
drop policy if exists "own health read" on public.health_daily;
create policy "own health read" on public.health_daily for select to authenticated using (auth.uid() = user_id);
-- Writes come only from the health edge function (service role), so there is no insert policy.
