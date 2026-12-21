-- RecruitFlow initial schema and access policies.
-- Apply this migration in the Supabase SQL editor before using database features.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  role text not null default 'candidate' check (role in ('candidate', 'recruiter')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  recruiter_id uuid not null references public.profiles(id) on delete restrict,
  title text not null check (length(trim(title)) > 0),
  department text not null check (length(trim(department)) > 0),
  location text not null check (length(trim(location)) > 0),
  employment_type text not null check (employment_type in ('Full-time', 'Part-time', 'Contract', 'Internship')),
  status text not null default 'draft' check (status in ('draft', 'open', 'closed')),
  description text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  candidate_id uuid not null references public.profiles(id) on delete cascade,
  cover_letter text not null default '',
  status text not null default 'submitted' check (status in ('submitted', 'under_review', 'interview', 'offer', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint applications_one_per_candidate_per_job unique (job_id, candidate_id)
);

create index if not exists jobs_recruiter_status_created_idx on public.jobs (recruiter_id, status, created_at desc);
create index if not exists jobs_open_created_idx on public.jobs (created_at desc) where status = 'open';
create index if not exists applications_candidate_created_idx on public.applications (candidate_id, created_at desc);
create index if not exists applications_job_status_idx on public.applications (job_id, status);

create or replace function private.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.set_updated_at() from public, anon, authenticated;

create trigger profiles_set_updated_at before update on public.profiles for each row execute function private.set_updated_at();
create trigger jobs_set_updated_at before update on public.jobs for each row execute function private.set_updated_at();
create trigger applications_set_updated_at before update on public.applications for each row execute function private.set_updated_at();

-- Signup always creates a candidate. Client supplied metadata cannot assign recruiter privileges.
create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'full_name', ''), 'candidate');
  return new;
end;
$$;
revoke all on function private.handle_new_user() from public, anon, authenticated;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.handle_new_user();

create or replace function private.is_recruiter()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'recruiter');
$$;
create or replace function private.is_candidate()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'candidate');
$$;
create or replace function private.has_applied_to_job(target_job_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.applications a
    where a.job_id = target_job_id and a.candidate_id = (select auth.uid())
  );
$$;
revoke all on function private.is_recruiter() from public, anon;
revoke all on function private.is_candidate() from public, anon;
revoke all on function private.has_applied_to_job(uuid) from public, anon;
grant execute on function private.is_recruiter() to authenticated;
grant execute on function private.is_candidate() to authenticated;
grant execute on function private.has_applied_to_job(uuid) to authenticated;

alter table public.profiles enable row level security;
alter table public.jobs enable row level security;
alter table public.applications enable row level security;

revoke all on public.profiles, public.jobs, public.applications from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;
grant select on public.jobs to anon, authenticated;
grant insert, update, delete on public.jobs to authenticated;
grant select on public.applications to authenticated;
grant insert on public.applications to authenticated;
grant update (status) on public.applications to authenticated;

create policy profiles_select_self_or_recruiter_applicant on public.profiles for select to authenticated
using (
  id = (select auth.uid())
  or (select private.is_recruiter()) and exists (
    select 1 from public.applications a join public.jobs j on j.id = a.job_id
    where a.candidate_id = profiles.id and j.recruiter_id = (select auth.uid())
  )
);
create policy profiles_update_self on public.profiles for update to authenticated
using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy jobs_public_open on public.jobs for select to anon
using (status = 'open');
create policy jobs_open_or_recruiter_owned on public.jobs for select to authenticated
using (
  status = 'open'
  or (select private.is_recruiter()) and recruiter_id = (select auth.uid())
  or (select private.is_candidate()) and (select private.has_applied_to_job(id))
);
create policy jobs_recruiter_insert_own on public.jobs for insert to authenticated
with check ((select private.is_recruiter()) and recruiter_id = (select auth.uid()));
create policy jobs_recruiter_update_own on public.jobs for update to authenticated
using ((select private.is_recruiter()) and recruiter_id = (select auth.uid()))
with check ((select private.is_recruiter()) and recruiter_id = (select auth.uid()));
create policy jobs_recruiter_delete_own on public.jobs for delete to authenticated
using ((select private.is_recruiter()) and recruiter_id = (select auth.uid()));

create policy applications_candidate_or_job_recruiter_read on public.applications for select to authenticated
using (
  candidate_id = (select auth.uid())
  or (select private.is_recruiter()) and exists (
    select 1 from public.jobs j where j.id = applications.job_id and j.recruiter_id = (select auth.uid())
  )
);
create policy applications_candidate_apply_to_open_job on public.applications for insert to authenticated
with check (
  (select private.is_candidate()) and candidate_id = (select auth.uid())
  and exists (select 1 from public.jobs j where j.id = applications.job_id and j.status = 'open')
);
create policy applications_recruiter_update_own_job on public.applications for update to authenticated
using ((select private.is_recruiter()) and exists (
  select 1 from public.jobs j where j.id = applications.job_id and j.recruiter_id = (select auth.uid())
))
with check ((select private.is_recruiter()) and exists (
  select 1 from public.jobs j where j.id = applications.job_id and j.recruiter_id = (select auth.uid())
));
