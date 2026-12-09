begin;

alter table public.machine_readings add column telemetry jsonb;
alter table public.machine_readings add constraint telemetry_device_only
  check (telemetry is null or (source = 'device' and jsonb_typeof(telemetry) = 'object'));

alter function public.ingest_machine_device_reading(uuid,text,uuid,integer) set schema moment_private;
revoke all on function moment_private.ingest_machine_device_reading(uuid,text,uuid,integer) from service_role;

create function public.ingest_machine_device_reading(p_machine uuid, p_hash text, p_reading uuid, p_volume integer, p_telemetry jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  receipt jsonb;
  existing_telemetry jsonb;
begin
  if p_telemetry is not null and jsonb_typeof(p_telemetry) <> 'object' then
    return jsonb_build_object('status','invalid');
  end if;
  receipt := moment_private.ingest_machine_device_reading(p_machine,p_hash,p_reading,p_volume);
  if receipt->>'status' = 'created' then
    if p_telemetry is not null then
      update public.machine_readings set telemetry=p_telemetry where id=p_reading and machine_id=p_machine;
    end if;
  elsif receipt->>'status' = 'duplicate' then
    select telemetry into existing_telemetry from public.machine_readings where id=p_reading and machine_id=p_machine;
    if existing_telemetry is distinct from p_telemetry then
      return jsonb_build_object('status','conflict');
    end if;
  end if;
  return receipt;
end
$$;

create function public.ingest_machine_device_reading(p_machine uuid, p_hash text, p_reading uuid, p_volume integer)
returns jsonb language sql security definer set search_path = ''
as $$ select public.ingest_machine_device_reading(p_machine,p_hash,p_reading,p_volume,null::jsonb); $$;

revoke all on function public.ingest_machine_device_reading(uuid,text,uuid,integer,jsonb) from public,anon,authenticated,service_role;
revoke all on function public.ingest_machine_device_reading(uuid,text,uuid,integer) from public,anon,authenticated,service_role;
grant execute on function public.ingest_machine_device_reading(uuid,text,uuid,integer,jsonb) to service_role;
grant execute on function public.ingest_machine_device_reading(uuid,text,uuid,integer) to service_role;

commit;
