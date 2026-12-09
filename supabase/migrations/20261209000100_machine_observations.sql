begin;

create table public.machine_observation_viewers (
  machine_id uuid not null references public.machines(id) on delete cascade,
  viewer_id uuid not null references auth.users(id) on delete cascade,
  primary key (machine_id, viewer_id)
);

create table public.machine_observations (
  id uuid primary key default gen_random_uuid(),
  machine_id uuid not null references public.machines(id) on delete cascade,
  study_id text not null check (study_id ~ '^[a-zA-Z0-9_-]{1,48}$'),
  site_code text not null check (site_code ~ '^[a-zA-Z0-9_-]{1,48}$'),
  birth_time_utc timestamptz not null,
  measurement_time_utc timestamptz not null check (measurement_time_utc >= birth_time_utc),
  reference_blood_loss_ml numeric check (reference_blood_loss_ml between 0 and 99999.99),
  esp32_net_mass_g numeric check (esp32_net_mass_g between -1000000 and 1000000),
  esp32_estimated_ml numeric check (esp32_estimated_ml between 0 and 1000000),
  esp32_rate_ml_min numeric check (esp32_rate_ml_min between 0 and 1000000),
  heart_rate_bpm integer check (heart_rate_bpm between 1 and 400),
  systolic_bp_mmhg integer check (systolic_bp_mmhg between 1 and 400),
  diastolic_bp_mmhg integer check (diastolic_bp_mmhg between 1 and systolic_bp_mmhg and diastolic_bp_mmhg <= 400),
  device_fault boolean,
  intervention_code text check (intervention_code ~ '^[a-zA-Z0-9_-]{1,48}$'),
  intervention_time_utc timestamptz,
  check ((intervention_code is null) = (intervention_time_utc is null)),
  check (intervention_time_utc between birth_time_utc and measurement_time_utc),
  check (device_fault is false or (esp32_net_mass_g is null and esp32_estimated_ml is null and esp32_rate_ml_min is null))
);

create index machine_observations_recent on public.machine_observations(machine_id, measurement_time_utc desc, id desc);
alter table public.machine_observation_viewers enable row level security;
alter table public.machine_observations enable row level security;
revoke all on public.machine_observation_viewers, public.machine_observations from public, anon, authenticated;
grant select, insert, delete on public.machine_observation_viewers to authenticated;
grant select, insert on public.machine_observations to authenticated;

create function moment_private.can_access_machine_observations(target uuid, owner_only boolean)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and not p.is_demo)
    and coalesce((select auth.jwt()->>'is_anonymous'), 'false') <> 'true'
    and (exists (select 1 from public.machines m where m.id=target and m.owner_id=(select auth.uid()))
      or (not owner_only and exists (select 1 from public.machine_observation_viewers v
        where v.machine_id=target and v.viewer_id=(select auth.uid()))));
$$;
revoke all on function moment_private.can_access_machine_observations(uuid, boolean) from public, anon, authenticated;
grant execute on function moment_private.can_access_machine_observations(uuid, boolean) to authenticated;

create policy machine_observation_viewers_read on public.machine_observation_viewers for select to authenticated
using (moment_private.can_access_machine_observations(machine_id, true)
  or (viewer_id=(select auth.uid()) and moment_private.can_access_machine_observations(machine_id, false)));
create policy machine_observation_viewers_insert on public.machine_observation_viewers for insert to authenticated
with check (viewer_id <> (select auth.uid()) and moment_private.can_access_machine_observations(machine_id, true));
create policy machine_observation_viewers_delete on public.machine_observation_viewers for delete to authenticated
using (moment_private.can_access_machine_observations(machine_id, true));
create policy machine_observations_read on public.machine_observations for select to authenticated
using (moment_private.can_access_machine_observations(machine_id, false));
create policy machine_observations_insert on public.machine_observations for insert to authenticated
with check (moment_private.can_access_machine_observations(machine_id, true));

commit;
