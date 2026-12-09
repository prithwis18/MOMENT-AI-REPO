-- Execute on a disposable Supabase project with psql -v ON_ERROR_STOP=1.
begin;

insert into auth.users (id, email) values
  ('10000000-0000-4000-8000-000000000011', 'observation-owner@example.invalid'),
  ('10000000-0000-4000-8000-000000000012', 'observation-viewer@example.invalid');

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000011', true);
insert into public.machines (id, name, serial) values
  ('20000000-0000-4000-8000-000000000011', 'Observation test', 'MOMENT-OBS-TEST');
insert into public.machine_observations (machine_id, study_id, site_code, birth_time_utc, measurement_time_utc)
  values ('20000000-0000-4000-8000-000000000011', 'BENCH-1', 'LAB', '2026-12-09 12:00Z', '2026-12-09 12:30Z');

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000012', true);
do $$ begin
  if exists(select 1 from public.machine_observations) then raise exception 'Unassigned viewer could read observations'; end if;
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000011', true);
insert into public.machine_observation_viewers(machine_id, viewer_id)
values ('20000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000012');

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000012', true);
do $$ begin
  if not exists(select 1 from public.machine_observations where study_id='BENCH-1') then raise exception 'Assigned viewer could not read'; end if;
  if exists(select 1 from public.machines where serial='MOMENT-OBS-TEST') then raise exception 'Observation grant exposed machine management'; end if;
  begin
    insert into public.machine_observations (machine_id, study_id, site_code, birth_time_utc, measurement_time_utc)
      values ('20000000-0000-4000-8000-000000000011', 'BENCH-2', 'LAB', '2026-12-09 12:00Z', '2026-12-09 12:31Z');
    raise exception 'Assigned viewer could write observations';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000011', true);
delete from public.machine_observation_viewers where machine_id='20000000-0000-4000-8000-000000000011';
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000012', true);
do $$ begin
  if exists(select 1 from public.machine_observations) then raise exception 'Revoked viewer could read observations'; end if;
end $$;

rollback;
