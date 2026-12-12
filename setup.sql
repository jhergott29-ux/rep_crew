-- Rep Crew database. Paste all of this into Supabase → SQL Editor → New query → Run.

-- Private: each person's full tracker (weights, body stats, journal, logs). Only the owner can read or write it.
create table if not exists public.trackers (
  user_id uuid primary key references auth.users on delete cascade,
  username text not null,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.trackers enable row level security;
create policy "own tracker read"   on public.trackers for select to authenticated using (auth.uid() = user_id);
create policy "own tracker insert" on public.trackers for insert to authenticated with check (auth.uid() = user_id);
create policy "own tracker update" on public.trackers for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Shared: only name, level, planned-workout streak and % of plan. Everyone signed in can read it; you can only write your own row.
create table if not exists public.board (
  user_id uuid primary key references auth.users on delete cascade,
  username text not null,
  level text,
  streak int not null default 0,
  best int not null default 0,
  week_start date,
  week_done int,
  week_planned int,
  week_pct int,
  overall_pct int,
  updated_at timestamptz not null default now()
);
alter table public.board enable row level security;
create policy "crew can read board" on public.board for select to authenticated using (true);
create policy "own board insert"    on public.board for insert to authenticated with check (auth.uid() = user_id);
create policy "own board update"    on public.board for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
