-- Execute on a disposable project with psql -v ON_ERROR_STOP=1 -f this-file.
-- Everything in this test is rolled back.
begin;

insert into auth.users (id, email) values
  ('10000000-0000-4000-8000-000000000001', 'synthetic-owner@example.invalid'),
  ('10000000-0000-4000-8000-000000000002', 'synthetic-other@example.invalid');

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);

insert into public.research_sessions (id, research_code) values
  ('20000000-0000-4000-8000-000000000001', 'SIM-RLS-1');
insert into public.research_readings (id, session_id, volume_ml) values
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', 0);

do $$
begin
  if not exists (select 1 from public.research_sessions
    where id = '20000000-0000-4000-8000-000000000001' and owner_id = auth.uid()) then
    raise exception 'Failed to derive session ownership';
  end if;
  if not exists (select 1 from public.research_readings
    where id = '30000000-0000-4000-8000-000000000001' and volume_ml = 0 and source = 'simulated') then
    raise exception 'Owner cannot see their reading';
  end if;
end
$$;

select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
do $$
begin
  if exists (select 1 from public.research_sessions where id = '20000000-0000-4000-8000-000000000001')
    or exists (select 1 from public.research_readings where id = '30000000-0000-4000-8000-000000000001') then
    raise exception 'Cross-account read succeeded';
  end if;

  begin
    insert into public.research_readings (id, session_id, volume_ml) values
      ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001', 50);
    raise exception 'Cross-account insert succeeded';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.research_sessions (id, owner_id, research_code) values
      ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'SIM-RLS-2');
    raise exception 'Explicit owner assignment succeeded';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.research_sessions set owner_id = auth.uid()
      where id = '20000000-0000-4000-8000-000000000001';
    raise exception 'Explicit owner update succeeded';
  exception when insufficient_privilege then null;
  end;
end
$$;

set local role anon;
do $$
begin
  begin
    perform id from public.research_sessions limit 1;
    raise exception 'Anonymous session read succeeded';
  exception when insufficient_privilege then null;
  end;
end
$$;

rollback;
