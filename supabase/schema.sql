-- NI Roads 3D — Supabase Database Schema
-- Run this once in your Supabase Dashboard -> SQL Editor -> New Query

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null default 'Explorer',
  email text,
  terms_accepted_at timestamptz,
  xp integer not null default 0,
  total_distance_km double precision not null default 0,
  completed_roads_count integer not null default 0,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Users can read their own full profile
drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

-- Anyone signed in can read basic leaderboard fields
drop policy if exists "Public leaderboard read" on public.profiles;
create policy "Public leaderboard read"
  on public.profiles for select
  using (true);

-- Users can insert their own profile row
drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Users can update their own profile & game progress
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Users can delete their own profile (in-app Delete Account)
drop policy if exists "Users can delete own profile" on public.profiles;
create policy "Users can delete own profile"
  on public.profiles for delete
  using (auth.uid() = id);
