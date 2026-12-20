-- RecruitFlow completion migration.
-- Run once after 202610120001_recruitflow.sql.

-- Normalize the application workflow and make pending the only initial status.
alter table public.applications drop constraint if exists applications_status_check;
update public.applications
set status = case
  when status in ('submitted', 'under_review') then 'pending'
  when status = 'interview' then 'shortlisted'
  when status = 'offer' then 'hired'
  else status
end;

alter table public.applications
  alter column status set default 'pending',
  add constraint applications_status_check
  check (status in ('pending', 'shortlisted', 'rejected', 'hired'));

create or replace function private.normalize_application_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is not null then
    new.candidate_id := (select auth.uid());
  end;
  new.status := 'pending';
  return new;
end;
$$;
revoke all on function private.normalize_application_insert() from public, anon, authenticated;

drop trigger if exists applications_normalize_insert on public.applications;
create trigger applications_normalize_insert
before insert on public.applications
for each row execute function private.normalize_application_insert();

-- Candidates may insert only application content, not a fabricated status.
revoke insert on public.applications from authenticated;
grant insert (job_id, candidate_id, cover_letter) on public.applications to authenticated;

-- Candidate withdrawal is allowed until a recruiter makes a final decision.
grant delete on public.applications to authenticated;

drop policy if exists applications_candidate_apply_to_open_job on public.applications;
create policy applications_candidate_apply_to_open_job on public.applications for insert to authenticated
with check (
  (select private.is_candidate())
  and candidate_id = (select auth.uid())
  and exists (
    select 1 from public.jobs j
    where j.id = applications.job_id and j.status = 'open'
  )
);

drop policy if exists applications_candidate_withdraw on public.applications;
create policy applications_candidate_withdraw on public.applications for delete to authenticated
using (
  (select private.is_candidate())
  and candidate_id = (select auth.uid())
  and status in ('pending', 'shortlisted')
);

drop policy if exists applications_recruiter_update_own_job on public.applications;
create policy applications_recruiter_update_own_job on public.applications for update to authenticated
using ((select private.is_recruiter()) and exists (
  select 1 from public.jobs j
  where j.id = applications.job_id and j.recruiter_id = (select auth.uid())
))
with check (
  (select private.is_recruiter())
  and status in ('pending', 'shortlisted', 'rejected', 'hired')
  and exists (
    select 1 from public.jobs j
    where j.id = applications.job_id and j.recruiter_id = (select auth.uid())
  )
);
