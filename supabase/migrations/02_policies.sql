-- SafeTap Row Level Security Policies
-- Migration Path: supabase/migrations/02_policies.sql

-- Enable RLS on all tables
alter table public.profiles enable row level security;
alter table public.families enable row level security;
alter table public.family_members enable row level security;
alter table public.destinations enable row level security;
alter table public.check_ins enable row level security;
alter table public.alerts enable row level security;
alter table public.reward_catalog enable row level security;
alter table public.reward_requests enable row level security;
alter table public.child_stats enable row level security;
alter table public.push_tokens enable row level security;

----------------------------------------------------
-- 1. PROFILES POLICIES
----------------------------------------------------
create policy "Allow users to read profiles within their families"
  on public.profiles for select
  using (
    auth.uid() = id or
    exists (
      select 1 from public.family_members m1
      join public.family_members m2 on m1.family_id = m2.family_id
      where m1.user_id = auth.uid() and m2.user_id = public.profiles.id
    )
  );

create policy "Allow users to update their own profile details"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

----------------------------------------------------
-- 2. FAMILIES POLICIES
----------------------------------------------------
create policy "Allow family members to view their family details"
  on public.families for select
  using (
    exists (
      select 1 from public.family_members
      where family_id = public.families.id and user_id = auth.uid()
    )
  );

create policy "Allow parents to register a family"
  on public.families for insert
  with check (
    auth.uid() = created_by and
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'parent'
    )
  );

create policy "Allow family owners to modify family details"
  on public.families for update
  using (auth.uid() = created_by)
  with check (auth.uid() = created_by);

----------------------------------------------------
-- 3. FAMILY_MEMBERS POLICIES
----------------------------------------------------
create policy "Allow members to view family membership lists"
  on public.family_members for select
  using (
    user_id = auth.uid() or
    exists (
      select 1 from public.family_members m
      where m.family_id = public.family_members.family_id and m.user_id = auth.uid()
    )
  );

create policy "Allow self-joins or parent invitations to memberships"
  on public.family_members for insert
  with check (
    user_id = auth.uid() or
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'parent'
    )
  );

create policy "Allow users or parents to remove memberships"
  on public.family_members for delete
  using (
    user_id = auth.uid() or
    exists (
      select 1 from public.profiles p
      join public.family_members m on p.id = m.user_id
      where p.id = auth.uid() and p.role = 'parent' and m.family_id = public.family_members.family_id
    )
  );

----------------------------------------------------
-- 4. DESTINATIONS POLICIES
----------------------------------------------------
create policy "Allow family members to read destinations"
  on public.destinations for select
  using (
    exists (
      select 1 from public.family_members
      where family_id = public.destinations.family_id and user_id = auth.uid()
    )
  );

create policy "Allow only family parents to create destinations"
  on public.destinations for insert
  with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'parent'
    ) and
    exists (
      select 1 from public.family_members
      where family_id = public.destinations.family_id and user_id = auth.uid()
    )
  );

create policy "Allow only family parents to edit destinations"
  on public.destinations for update
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'parent'
    ) and
    exists (
      select 1 from public.family_members
      where family_id = public.destinations.family_id and user_id = auth.uid()
    )
  );

create policy "Allow only family parents to delete destinations"
  on public.destinations for delete
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'parent'
    ) and
    exists (
      select 1 from public.family_members
      where family_id = public.destinations.family_id and user_id = auth.uid()
    )
  );

----------------------------------------------------
-- 5. CHECK_INS POLICIES
----------------------------------------------------
create policy "Allow family members to view check-ins"
  on public.check_ins for select
  using (
    exists (
      select 1 from public.family_members
      where family_id = public.check_ins.family_id and user_id = auth.uid()
    )
  );

create policy "Allow children to submit check-ins in their family"
  on public.check_ins for insert
  with check (
    child_id = auth.uid() and
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'child'
    ) and
    exists (
      select 1 from public.family_members
      where family_id = public.check_ins.family_id and user_id = auth.uid()
    )
  );

-- No update/delete policies are created for check_ins to protect ledger immutability!

----------------------------------------------------
-- 6. ALERTS POLICIES
----------------------------------------------------
create policy "Allow family members to read alerts"
  on public.alerts for select
  using (
    exists (
      select 1 from public.family_members
      where family_id = public.alerts.family_id and user_id = auth.uid()
    )
  );

create policy "Allow systems or family members to log alerts"
  on public.alerts for insert
  with check (
    exists (
      select 1 from public.family_members
      where family_id = public.alerts.family_id and user_id = auth.uid()
    )
  );

create policy "Allow only parents to mark alerts as read/resolved"
  on public.alerts for update
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'parent'
    ) and
    exists (
      select 1 from public.family_members
      where family_id = public.alerts.family_id and user_id = auth.uid()
    )
  );

----------------------------------------------------
-- 7. REWARD_CATALOG POLICIES
----------------------------------------------------
create policy "Allow family members to view reward catalog items"
  on public.reward_catalog for select
  using (
    exists (
      select 1 from public.family_members
      where family_id = public.reward_catalog.family_id and user_id = auth.uid()
    )
  );

create policy "Allow parents to manage reward catalog"
  on public.reward_catalog for all
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'parent'
    ) and
    exists (
      select 1 from public.family_members
      where family_id = public.reward_catalog.family_id and user_id = auth.uid()
    )
  );

----------------------------------------------------
-- 8. REWARD_REQUESTS POLICIES
----------------------------------------------------
create policy "Allow family members to read reward requests"
  on public.reward_requests for select
  using (
    exists (
      select 1 from public.family_members
      where family_id = public.reward_requests.family_id and user_id = auth.uid()
    )
  );

create policy "Allow children to request rewards in their family"
  on public.reward_requests for insert
  with check (
    child_id = auth.uid() and
    status = 'pending' and
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'child'
    ) and
    exists (
      select 1 from public.family_members
      where family_id = public.reward_requests.family_id and user_id = auth.uid()
    )
  );

create policy "Allow only parents to review and update reward request status"
  on public.reward_requests for update
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'parent'
    ) and
    exists (
      select 1 from public.family_members
      where family_id = public.reward_requests.family_id and user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'parent'
    ) and
    exists (
      select 1 from public.family_members
      where family_id = public.reward_requests.family_id and user_id = auth.uid()
    )
  );

----------------------------------------------------
-- 9. CHILD_STATS POLICIES
----------------------------------------------------
create policy "Allow family members to view child stats"
  on public.child_stats for select
  using (
    exists (
      select 1 from public.family_members
      where family_id = public.child_stats.family_id and user_id = auth.uid()
    )
  );

-- No insert/update/delete policies are allowed on public.child_stats.
-- All modifications are completely locked out from frontend queries.
-- Stats adjustments MUST take place exclusively in secure backend functions using service_role credentials!

----------------------------------------------------
-- 10. PUSH_TOKENS POLICIES
----------------------------------------------------
create policy "Allow users full control over their own push tokens"
  on public.push_tokens for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
