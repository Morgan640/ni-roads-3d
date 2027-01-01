-- NI Roads 3D — Supabase Database Schema
-- Run this once in Supabase Dashboard -> SQL Editor -> New Query.
-- Safe to re-run, and safe if you already ran the earlier version.

-- 1) PUBLIC leaderboard table: nothing sensitive (no email, no game state)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null default 'Explorer',
  xp integer not null default 0,
  roads_walked integer not null default 0,
  updated_at timestamptz not null default now()
);

-- Migrate from the earlier layout (if present)
alter table public.profiles add column if not exists roads_walked integer not null default 0;

do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'profiles' and column_name = 'completed_roads_count') then
    update public.profiles set roads_walked = completed_roads_count where roads_walked = 0;
  end if;
end $$;

-- 2) PRIVATE per-player data (full save + Terms acceptance time)
create table if not exists public.player_state (
  id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  terms_accepted_at timestamptz,
  total_distance_km double precision not null default 0,
  updated_at timestamptz not null default now()
);

-- Move old private data out of profiles, then drop the exposed columns (incl. email)
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'profiles' and column_name = 'state') then
    insert into public.player_state (id, state, terms_accepted_at, total_distance_km, updated_at)
      select id, state, terms_accepted_at, total_distance_km, updated_at from public.profiles
      on conflict (id) do nothing;
  end if;
end $$;

alter table public.profiles drop column if exists email;
alter table public.profiles drop column if exists state;
alter table public.profiles drop column if exists terms_accepted_at;
alter table public.profiles drop column if exists total_distance_km;
alter table public.profiles drop column if exists completed_roads_count;

-- 3) Row Level Security
alter table public.profiles enable row level security;
alter table public.player_state enable row level security;

-- Anyone (guests included) can read the leaderboard
drop policy if exists "Users can read own profile" on public.profiles;
drop policy if exists "Public leaderboard read" on public.profiles;
create policy "Public leaderboard read"
  on public.profiles for select
  to anon, authenticated
  using (true);

-- Only the signed-in owner can write their own leaderboard row
drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Users can delete own profile" on public.profiles;
create policy "Users can delete own profile"
  on public.profiles for delete
  to authenticated
  using (auth.uid() = id);

-- Private player_state: owner only
drop policy if exists "Own state select" on public.player_state;
create policy "Own state select" on public.player_state
  for select to authenticated using (auth.uid() = id);

drop policy if exists "Own state insert" on public.player_state;
create policy "Own state insert" on public.player_state
  for insert to authenticated with check (auth.uid() = id);

drop policy if exists "Own state update" on public.player_state;
create policy "Own state update" on public.player_state
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Own state delete" on public.player_state;
create policy "Own state delete" on public.player_state
  for delete to authenticated using (auth.uid() = id);

-- 4) Table privileges (guests: read-only leaderboard; no access to player_state)
grant select on public.profiles to anon, authenticated;
grant insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.player_state to authenticated;

-- Fast top-50 ordering
create index if not exists profiles_xp_desc_idx on public.profiles (xp desc);
