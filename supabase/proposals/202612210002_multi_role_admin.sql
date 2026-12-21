-- STAGING PROPOSAL ONLY - DO NOT APPLY UNTIL THE LIVE BASELINE IS RECONCILED.
-- This is additive and assumes public.profiles, public.jobs and public.applications exist.

begin;

alter table public.profiles
  add column if not exists account_status text not null default 'active';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'profiles_account_status_check'
  ) then
    alter table public.profiles
      add constraint profiles_account_status_check
      check (account_status in ('active', 'suspended'));
  end if;
end;
$$;

alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('candidate', 'recruiter', 'admin'));

create table if not exists public.user_roles (
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null check (role in ('candidate', 'recruiter', 'admin')),
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  unique (user_id, role)
);

insert into public.user_roles (user_id, role)
select id, role
from public.profiles
on conflict (user_id, role) do nothing;

create table if not exists public.recruiter_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  requested_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id) on delete set null,
  decision_note text
);

create unique index if not exists recruiter_requests_one_pending_per_user
on public.recruiter_requests (user_id)
where status = 'pending';

create table if not exists public.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.profiles(id) on delete set null,
  target_user_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function private.has_role(target_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.profiles p on p.id = ur.user_id
    where ur.user_id = (select auth.uid())
      and ur.role = target_role
      and p.account_status = 'active'
  );
$$;

create or replace function private.is_candidate()
returns boolean language sql stable security definer set search_path = ''
as $$ select private.has_role('candidate'); $$;

create or replace function private.is_recruiter()
returns boolean language sql stable security definer set search_path = ''
as $$ select private.has_role('recruiter') or private.has_role('admin'); $$;

create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select private.has_role('admin'); $$;

revoke all on function private.has_role(text)
  from public, anon, authenticated;
revoke all on function private.is_candidate()
  from public, anon, authenticated;
revoke all on function private.is_recruiter()
  from public, anon, authenticated;
revoke all on function private.is_admin()
  from public, anon, authenticated;

grant execute on function private.has_role(text) to authenticated;
grant execute on function private.is_candidate() to authenticated;
grant execute on function private.is_recruiter() to authenticated;
grant execute on function private.is_admin() to authenticated;

commit;
