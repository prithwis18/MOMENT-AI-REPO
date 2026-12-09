-- Run on a disposable database after both migrations. All fixture writes roll back.
begin;
insert into auth.users(id, email) values
  ('10000000-0000-4000-8000-000000000003', 'preferences-owner@example.invalid'),
  ('10000000-0000-4000-8000-000000000004', 'preferences-other@example.invalid');

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000003","is_anonymous":false}', true);

insert into public.research_preferences(threshold, units, theme_preference, notifications)
values (380, 'mL', 'light', false);
insert into public.research_preferences(threshold, units, theme_preference, notifications)
values (440, 'L', 'dark', true)
on conflict (owner_id) do update
set threshold = excluded.threshold, units = excluded.units,
    theme_preference = excluded.theme_preference, notifications = excluded.notifications;

do $$
begin
  if not exists (select 1 from public.research_preferences where owner_id = auth.uid() and threshold = 440 and units = 'L') then
    raise exception 'Owner cannot read updated preferences';
  end if;
  begin
    update public.research_preferences set owner_id = '10000000-0000-4000-8000-000000000004';
    raise exception 'Preference ownership can be changed';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000004', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000004","is_anonymous":false}', true);
do $$
begin
  if exists (select 1 from public.research_preferences) then
    raise exception 'Another account can read preferences';
  end if;
  update public.research_preferences set threshold = 500;
  if found then raise exception 'Another account can update preferences'; end if;
end $$;

reset role;
-- Seed a saturated window one minute ahead so the test survives a clock boundary.
insert into moment_private.research_write_windows(owner_id, operation, starts_at, hits)
values ('10000000-0000-4000-8000-000000000003', 'research_sessions', date_trunc('minute', clock_timestamp()) + interval '1 minute', 15);
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000003","is_anonymous":false}', true);
do $$
begin
  begin
    insert into public.research_sessions(id, research_code)
    values ('20000000-0000-4000-8000-000000000003', 'SIM-LIMIT');
    raise exception 'Saturated account can still create sessions';
  exception when sqlstate 'PT429' then null;
  end;
  if exists (select 1 from public.research_sessions where id = '20000000-0000-4000-8000-000000000003') then
    raise exception 'Rejected write was retained';
  end if;
end $$;

select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000003","is_anonymous":true}', true);
do $$
begin
  if exists (select 1 from public.research_preferences) then
    raise exception 'Anonymous account can read preferences';
  end if;
end $$;

set local role anon;
do $$
begin
  begin
    perform units from public.research_preferences;
    raise exception 'Anonymous role has a preferences grant';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
