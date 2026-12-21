-- STAGING PROPOSAL ONLY - DO NOT APPLY UNTIL BASELINE IS RECONCILED.
-- Applies after 202610120001_recruitflow.sql and 202611290002_completion.sql.

begin;

alter table public.applications
  drop constraint if exists applications_status_check;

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
  check (status in ('pending', 'shortlisted', 'rejected', 'hired', 'withdrawn'));

create or replace function private.prevent_application_identity_change()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.job_id is distinct from old.job_id
     or new.candidate_id is distinct from old.candidate_id then
    raise exception using
      errcode = '42501',
      message = 'Application job and candidate cannot be changed.';
  end if;
  return new;
end;
$$;

drop trigger if exists applications_identity_immutable on public.applications;
create trigger applications_identity_immutable
before update on public.applications
for each row execute function private.prevent_application_identity_change();

create or replace function public.withdraw_application(p_application_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null or not private.is_candidate() then
    raise exception using
      errcode = '42501',
      message = 'Active candidate access is required.';
  end if;

  update public.applications
  set status = 'withdrawn'
  where id = p_application_id
    and candidate_id = v_user_id
    and status in ('pending', 'shortlisted');

  if not found then
    raise exception using
      errcode = 'P0002',
      message = 'Eligible application not found.';
  end if;
end;
$$;

revoke all on function public.withdraw_application(uuid)
  from public, anon, authenticated;
grant execute on function public.withdraw_application(uuid) to authenticated;

commit;

