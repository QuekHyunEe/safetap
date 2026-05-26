-- SafeTap Singapore Child Safety App Schema Migration
-- Migration Path: supabase/migrations/01_schema.sql

-- Enable uuid extension
create extension if not exists "uuid-ossp";

-- 1. PROFILES Table (Extends auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text not null,
  role text not null check (role in ('parent', 'child')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable Realtime for profiles
alter table public.profiles replica identity full;

-- 2. FAMILIES Table
create table public.families (
  id uuid default gen_random_uuid() primary key,
  family_name text not null,
  created_by uuid references public.profiles(id) on delete set null,
  invite_code text unique not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. FAMILY_MEMBERS Table
create table public.family_members (
  id uuid default gen_random_uuid() primary key,
  family_id uuid references public.families(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  role text not null check (role in ('parent', 'child')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (family_id, user_id)
);

-- 4. DESTINATIONS Table
create table public.destinations (
  id uuid default gen_random_uuid() primary key,
  family_id uuid references public.families(id) on delete cascade not null,
  child_id uuid references public.profiles(id) on delete cascade not null,
  created_by uuid references public.profiles(id) on delete set null not null,
  name text not null,
  type text not null check (type in ('home', 'school', 'tuition', 'other')),
  postal_code text not null,
  address text,
  latitude double precision not null,
  longitude double precision not null,
  radius_meters integer not null default 100 check (radius_meters >= 10 and radius_meters <= 1000),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 5. CHECK_INS Table
create table public.check_ins (
  id uuid default gen_random_uuid() primary key,
  child_id uuid references public.profiles(id) on delete cascade not null,
  family_id uuid references public.families(id) on delete cascade not null,
  destination_id uuid references public.destinations(id) on delete set null,
  check_in_type text not null, -- 'home', 'school', 'way', 'late', 'checkin', 'sos'
  latitude double precision not null,
  longitude double precision not null,
  distance_meters double precision,
  verification_status text not null check (verification_status in ('verified', 'rejected', 'unverified')),
  message text,
  points_awarded integer not null default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 6. ALERTS Table
create table public.alerts (
  id uuid default gen_random_uuid() primary key,
  family_id uuid references public.families(id) on delete cascade not null,
  child_id uuid references public.profiles(id) on delete cascade not null,
  parent_id uuid references public.profiles(id) on delete set null,
  alert_type text not null, -- 'sos', 'missed_check_in', 'false_attempt', 'trust_penalty'
  severity text not null check (severity in ('low', 'medium', 'high', 'critical')),
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 7. REWARD_CATALOG Table
create table public.reward_catalog (
  id uuid default gen_random_uuid() primary key,
  family_id uuid references public.families(id) on delete cascade not null,
  title text not null,
  description text,
  points_cost integer not null check (points_cost > 0),
  limit_type text not null check (limit_type in ('daily', 'weekly', 'once')),
  created_by uuid references public.profiles(id) on delete set null not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 8. REWARD_REQUESTS Table
create table public.reward_requests (
  id uuid default gen_random_uuid() primary key,
  family_id uuid references public.families(id) on delete cascade not null,
  child_id uuid references public.profiles(id) on delete cascade not null,
  reward_id uuid references public.reward_catalog(id) on delete cascade not null,
  status text not null check (status in ('pending', 'approved', 'rejected')) default 'pending',
  points_cost integer not null,
  requested_at timestamp with time zone default timezone('utc'::text, now()) not null,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamp with time zone
);

-- 9. CHILD_STATS Table
create table public.child_stats (
  child_id uuid references public.profiles(id) on delete cascade primary key,
  family_id uuid references public.families(id) on delete cascade not null,
  points integer not null default 0 check (points >= 0),
  streak_count integer not null default 0 check (streak_count >= 0),
  trust_score integer not null default 100 check (trust_score >= 0 and trust_score <= 100),
  false_attempt_count integer not null default 0 check (false_attempt_count >= 0),
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 10. PUSH_TOKENS Table
create table public.push_tokens (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  token text unique not null,
  platform text not null, -- 'web', 'ios', 'android'
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  last_seen_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 11. AUTOMATIC PROFILE CREATION TRIGGER
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', 'User'),
    coalesce(new.raw_user_meta_data->>'role', 'parent')
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
