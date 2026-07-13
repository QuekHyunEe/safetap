-- SafeTap Database Schema Extension
-- Migration Path: supabase/migrations/03_tasks_habits.sql

-- Alter Profiles table to add Child onboarding columns
alter table public.profiles add column if not exists approval_status text check (approval_status in ('pending', 'approved', 'rejected')) default 'approved';
alter table public.profiles add column if not exists last_check_in_at timestamp with time zone;
alter table public.profiles add column if not exists current_status text;

-- 1. TASKS Table
create table public.tasks (
  id uuid default gen_random_uuid() primary key,
  family_id uuid references public.families(id) on delete cascade not null,
  child_id uuid references public.profiles(id) on delete cascade not null,
  created_by text not null check (created_by in ('parent', 'child')),
  title text not null,
  description text,
  points integer not null default 10 check (points >= 0),
  approval_status text not null check (approval_status in ('pending', 'approved', 'rejected')) default 'approved',
  repeat_type text not null check (repeat_type in ('none', 'once', 'daily', 'weekly', 'monthly')) default 'none',
  due_date timestamp with time zone,
  is_active boolean not null default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. TASK_COMPLETIONS Table
create table public.task_completions (
  id uuid default gen_random_uuid() primary key,
  family_id uuid references public.families(id) on delete cascade not null,
  task_id uuid references public.tasks(id) on delete cascade not null,
  child_id uuid references public.profiles(id) on delete cascade not null,
  completed_at timestamp with time zone default timezone('utc'::text, now()) not null,
  completion_status text not null check (completion_status in ('pending', 'approved', 'rejected')) default 'pending',
  points_awarded integer not null default 0 check (points_awarded >= 0),
  approved_by_parent_id uuid references public.profiles(id) on delete set null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. HABITS Table
create table public.habits (
  id uuid default gen_random_uuid() primary key,
  family_id uuid references public.families(id) on delete cascade not null,
  child_id uuid references public.profiles(id) on delete cascade not null,
  title text not null,
  description text,
  points integer not null default 5 check (points >= 0),
  repeat_frequency text not null check (repeat_frequency in ('daily', 'weekly', 'weekdays')) default 'daily',
  approval_status text not null check (approval_status in ('pending', 'approved', 'rejected')) default 'approved',
  is_active boolean not null default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 4. HABIT_LOGS Table
create table public.habit_logs (
  id uuid default gen_random_uuid() primary key,
  family_id uuid references public.families(id) on delete cascade not null,
  child_id uuid references public.profiles(id) on delete cascade not null,
  habit_id uuid references public.habits(id) on delete cascade not null,
  logged_date date not null default current_date,
  points_awarded integer not null default 0 check (points_awarded >= 0),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (child_id, habit_id, logged_date)
);

-- 5. SICK_DAYS Table
create table public.sick_days (
  id uuid default gen_random_uuid() primary key,
  family_id uuid references public.families(id) on delete cascade not null,
  child_id uuid references public.profiles(id) on delete cascade not null,
  start_date date not null,
  end_date date not null,
  reason text,
  created_by_parent_id uuid references public.profiles(id) on delete set null not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS
alter table public.tasks enable row level security;
alter table public.task_completions enable row level security;
alter table public.habits enable row level security;
alter table public.habit_logs enable row level security;
alter table public.sick_days enable row level security;

-- Policies for TASKS
create policy "Allow family members to view tasks"
  on public.tasks for select
  using (
    exists (
      select 1 from public.family_members
      where family_id = public.tasks.family_id and user_id = auth.uid()
    )
  );

create policy "Allow parents to manage tasks, children to create pending tasks"
  on public.tasks for insert
  with check (
    exists (
      select 1 from public.family_members
      where family_id = public.tasks.family_id and user_id = auth.uid()
    )
  );

create policy "Allow parents full edits, children to update their pending tasks"
  on public.tasks for update
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'parent'
    ) or (
      child_id = auth.uid() and approval_status = 'pending'
    )
  );

create policy "Allow parents to delete tasks"
  on public.tasks for delete
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'parent'
    )
  );

-- Policies for TASK_COMPLETIONS
create policy "Allow family members to view completions"
  on public.task_completions for select
  using (
    exists (
      select 1 from public.family_members
      where family_id = public.task_completions.family_id and user_id = auth.uid()
    )
  );

create policy "Allow children to insert completions"
  on public.task_completions for insert
  with check (
    child_id = auth.uid() and
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'child'
    )
  );

create policy "Allow parents to approve completions"
  on public.task_completions for update
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'parent'
    )
  );

-- Policies for HABITS
create policy "Allow family members to view habits"
  on public.habits for select
  using (
    exists (
      select 1 from public.family_members
      where family_id = public.habits.family_id and user_id = auth.uid()
    )
  );

create policy "Allow parents to manage habits"
  on public.habits for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'parent'
    )
  );

-- Policies for HABIT_LOGS
create policy "Allow family members to view habit logs"
  on public.habit_logs for select
  using (
    exists (
      select 1 from public.family_members
      where family_id = public.habit_logs.family_id and user_id = auth.uid()
    )
  );

create policy "Allow children to submit habit logs"
  on public.habit_logs for insert
  with check (
    child_id = auth.uid() and
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'child'
    )
  );

-- Policies for SICK_DAYS
create policy "Allow family members to view sick days"
  on public.sick_days for select
  using (
    exists (
      select 1 from public.family_members
      where family_id = public.sick_days.family_id and user_id = auth.uid()
    )
  );

create policy "Allow parents to manage sick days"
  on public.sick_days for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'parent'
    )
  );
