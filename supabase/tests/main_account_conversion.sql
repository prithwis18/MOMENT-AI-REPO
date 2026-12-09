-- For a disposable project. Rolls back after verifying conversion and RLS.
begin;

insert into auth.users(id,email,email_confirmed_at,raw_app_meta_data)
values ('10000000-0000-4000-8000-000000000021','conversion-demo@example.invalid',now(),'{"moment_demo_fixture":true}'),
       ('10000000-0000-4000-8000-000000000022','conversion-other@example.invalid',now(),'{}');
update public.profiles set is_demo=true where id='10000000-0000-4000-8000-000000000021';
insert into public.machines(id,owner_id,name,serial) values
 ('20000000-0000-4000-8000-000000000021','10000000-0000-4000-8000-000000000021','Existing demo fixture','PRESERVE-21'),
 ('20000000-0000-4000-8000-000000000022','10000000-0000-4000-8000-000000000022','Other owner','PRESERVE-22');
insert into public.calibration_records(machine_id,performed_by,result) values
 ('20000000-0000-4000-8000-000000000021','10000000-0000-4000-8000-000000000021','pass');
insert into auth.sessions(id,user_id,created_at) values
 ('30000000-0000-4000-8000-000000000021','10000000-0000-4000-8000-000000000021',clock_timestamp()-interval '1 hour');
insert into moment_private.machine_device_keys(machine_id,key_hash) values
 ('20000000-0000-4000-8000-000000000021',repeat('c',64));

set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000021',true);
select set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000021","session_id":"30000000-0000-4000-8000-000000000021","amr":[{"method":"password","timestamp":1000}]}',true);
do $$ begin
  if not exists(select 1 from public.machines where serial='PRESERVE-21') then raise exception 'Demo should read before conversion'; end if;
  begin
    perform public.convert_moment_demo_to_main(auth.uid(),'$2b$12$'||repeat('a',53));
    raise exception 'Browser can invoke account conversion';
  exception when insufficient_privilege then null;
  end;
end $$;

set local role service_role;
select public.convert_moment_demo_to_main('10000000-0000-4000-8000-000000000021','$2b$12$'||repeat('a',53));
reset role;
do $$ begin
  if exists(select 1 from auth.sessions where id='30000000-0000-4000-8000-000000000021') then raise exception 'Old Auth session survived'; end if;
  if exists(select 1 from moment_private.machine_device_keys where machine_id='20000000-0000-4000-8000-000000000021') then raise exception 'Legacy device key survived'; end if;
  if not exists(select 1 from public.profiles where id='10000000-0000-4000-8000-000000000021' and not is_demo and display_name='Main Account') then raise exception 'Profile was not converted'; end if;
end $$;

set local role authenticated;
do $$ begin
  if public.moment_account_session_allowed() or exists(select 1 from public.machines) then raise exception 'Old JWT still reads owned resources'; end if;
  if public.manage_machine_device_key('20000000-0000-4000-8000-000000000021','rotate',repeat('a',64)) then raise exception 'Old JWT can create a device key'; end if;
  begin
    insert into public.machines(name,serial) values('Stale write','FORBIDDEN');
    raise exception 'Old JWT can register a machine';
  exception when insufficient_privilege then null;
  end;
end $$;

reset role;
insert into auth.sessions(id,user_id,created_at) values
 ('30000000-0000-4000-8000-000000000022','10000000-0000-4000-8000-000000000021',clock_timestamp());
set local role authenticated;
select set_config('request.jwt.claims','{"session_id":"30000000-0000-4000-8000-000000000022","app_metadata":{"moment_main_account":true},"amr":[{"method":"password","timestamp":1000}]}',true);
do $$ begin
  if public.moment_account_session_allowed() then raise exception 'A refreshed old authentication passed the cutover'; end if;
end $$;
select set_config('request.jwt.claims',jsonb_build_object(
 'session_id','30000000-0000-4000-8000-000000000022','app_metadata',jsonb_build_object('moment_main_account',true),
 'amr',jsonb_build_array(jsonb_build_object('method','recovery','timestamp',floor(extract(epoch from clock_timestamp()))+2)))::text,true);
do $$ begin
  if not public.moment_main_recovery_allowed() or public.moment_account_session_allowed() then raise exception 'Recovery gained broader access or was disabled'; end if;
end $$;
select set_config('request.jwt.claims',jsonb_build_object(
 'sub','10000000-0000-4000-8000-000000000021','session_id','30000000-0000-4000-8000-000000000022',
 'app_metadata',jsonb_build_object('moment_main_account',true),
 'amr',jsonb_build_array(jsonb_build_object('method','password','timestamp',floor(extract(epoch from clock_timestamp()))+2)))::text,true);
do $$ begin
  if not public.moment_account_session_allowed() then raise exception 'Fresh owner session was denied'; end if;
  if not exists(select 1 from public.machines where serial='PRESERVE-21') or not exists(select 1 from public.calibration_records) then raise exception 'Existing account data disappeared'; end if;
  if exists(select 1 from public.machines where serial='PRESERVE-22') then raise exception 'Owner can read another account'; end if;
  insert into public.machines(name,serial) values('ESP32 check','REAL-BENCH-21');
  update public.machines set name='ESP32 renamed' where serial='REAL-BENCH-21';
  if not found then raise exception 'Owner cannot update a machine'; end if;
  delete from public.machines where serial='REAL-BENCH-21';
  if not found then raise exception 'Owner cannot delete a machine'; end if;
  insert into public.research_sessions(id,research_code) values('80000000-0000-4000-8000-000000000021','MAIN-21');
  update public.research_sessions set research_code='MAIN-UPDATED' where research_code='MAIN-21';
  if not found then raise exception 'Main Account cannot update a research session'; end if;
  delete from public.research_sessions where research_code='MAIN-UPDATED';
  if not found then raise exception 'Main Account cannot delete a research session'; end if;
  if not public.manage_machine_device_key('20000000-0000-4000-8000-000000000021','rotate',repeat('b',64)) then raise exception 'Owner cannot generate a device key'; end if;
end $$;

set local role service_role;
do $$ declare reply jsonb; begin
  reply := public.ingest_machine_device_reading('20000000-0000-4000-8000-000000000021',repeat('b',64),
  '40000000-0000-4000-8000-000000000021',12,'{"net_mass_g":12.66,"rate_ml_min":null,"session_elapsed_ms":3000,"remaining_capacity_g":823.34,"warning_stage":0}'::jsonb);
  if reply->>'status' <> 'created' then raise exception 'Provisioned device could not publish'; end if;
end $$;
set local role authenticated;
do $$ begin
  if not exists(select 1 from public.machine_readings where source='device' and volume_ml=12) then raise exception 'Owner cannot read the device receipt'; end if;
end $$;

rollback;
