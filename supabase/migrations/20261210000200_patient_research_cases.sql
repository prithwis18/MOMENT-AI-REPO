begin;

create table public.patient_research_cases (
  id uuid primary key default gen_random_uuid(),
  machine_id uuid not null references public.machines(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 1 and 120),
  study_code text not null check (study_code ~ '^[a-zA-Z0-9_-]{1,48}$'),
  age_years smallint not null check (age_years between 0 and 130),
  weight_kg numeric(6,2) not null check (weight_kg > 0 and weight_kg <= 500),
  blood_group text check (blood_group in ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  condition_notes text not null check (char_length(trim(condition_notes)) between 1 and 2000),
  medical_history text check (char_length(medical_history) <= 2000),
  medications text check (char_length(medications) <= 2000),
  allergies text check (char_length(allergies) <= 2000),
  created_at timestamptz not null default clock_timestamp(),
  started_at timestamptz,
  ended_at timestamptz,
  unique (machine_id, study_code),
  check (started_at is null or started_at >= created_at),
  check (ended_at is null or (started_at is not null and ended_at > started_at))
);

create index patient_research_cases_recent on public.patient_research_cases (machine_id, created_at desc);
create unique index patient_research_cases_active on public.patient_research_cases (machine_id)
  where started_at is not null and ended_at is null;

alter table public.patient_research_cases enable row level security;
revoke all on public.patient_research_cases from public, anon, authenticated;
grant select on public.patient_research_cases to authenticated;
grant insert (machine_id, full_name, study_code, age_years, weight_kg, blood_group, condition_notes, medical_history, medications, allergies)
  on public.patient_research_cases to authenticated;
create policy own_patient_research_cases on public.patient_research_cases
  for all to authenticated
  using ((select public.moment_account_session_allowed()) and moment_private.can_access_machine_observations(machine_id, true))
  with check ((select public.moment_account_session_allowed()) and moment_private.can_access_machine_observations(machine_id, true));

create function public.record_patient_case(p_machine uuid, p_case uuid, p_start boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  moment_at timestamptz;
begin
  if p_start is null or not public.moment_account_session_allowed() or
    not moment_private.can_access_machine_observations(p_machine, true) then
    return false;
  end if;
  perform 1 from public.machines where id = p_machine for update;
  moment_at := clock_timestamp();
  if p_start then
    update public.patient_research_cases set started_at = moment_at
    where id = p_case and machine_id = p_machine and started_at is null;
  else
    update public.patient_research_cases set ended_at = moment_at
    where id = p_case and machine_id = p_machine and started_at < moment_at and ended_at is null;
  end if;
  return found;
end
$$;
revoke all on function public.record_patient_case(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.record_patient_case(uuid, uuid, boolean) to authenticated;

commit;
