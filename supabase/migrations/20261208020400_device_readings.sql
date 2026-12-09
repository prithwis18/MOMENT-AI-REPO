begin;

create table moment_private.machine_device_keys (
  machine_id uuid primary key references public.machines(id) on delete cascade,
  key_hash text not null check (key_hash ~ '^[a-f0-9]{64}$'),
  window_started timestamptz not null default now(),
  window_count integer not null default 0 check (window_count between 0 and 60)
);
alter table moment_private.machine_device_keys enable row level security;
revoke all on moment_private.machine_device_keys from public, anon, authenticated, service_role;

create function public.manage_machine_device_key(p_machine uuid, p_operation text, p_hash text default null)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.machines m join public.profiles p on p.id=m.owner_id
    where m.id=p_machine and m.owner_id=(select auth.uid()) and not p.is_demo
      and coalesce((select auth.jwt()->>'is_anonymous'),'false') <> 'true'
  ) then return false; end if;

  if p_operation='status' then
    return exists(select 1 from moment_private.machine_device_keys where machine_id=p_machine);
  elsif p_operation='rotate' and p_hash ~ '^[a-f0-9]{64}$' then
    insert into moment_private.machine_device_keys(machine_id,key_hash)
    values(p_machine,p_hash)
    on conflict(machine_id) do update
      set key_hash=excluded.key_hash,window_started=now(),window_count=0;
  elsif p_operation='revoke' and p_hash is null then
    delete from moment_private.machine_device_keys where machine_id=p_machine;
  else
    return false;
  end if;
  update public.machines set connection_verified_at=null where id=p_machine;
  return true;
end
$$;
revoke all on function public.manage_machine_device_key(uuid,text,text) from public,anon,authenticated,service_role;
grant execute on function public.manage_machine_device_key(uuid,text,text) to authenticated;

create function public.ingest_machine_device_reading(p_machine uuid, p_hash text, p_reading uuid, p_volume integer)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  device moment_private.machine_device_keys%rowtype;
  previous public.machine_readings%rowtype;
  received timestamptz := clock_timestamp();
begin
  if p_hash is null or p_hash !~ '^[a-f0-9]{64}$' or p_reading is null or p_volume is null or p_volume not between 0 and 10000 then
    return jsonb_build_object('status','invalid');
  end if;
  select * into device from moment_private.machine_device_keys
    where machine_id=p_machine and key_hash=p_hash for update;
  if not found then return jsonb_build_object('status','unauthorized'); end if;

  if received < device.window_started + interval '60 seconds' and device.window_count >= 60 then
    return jsonb_build_object('status','limited');
  end if;
  update moment_private.machine_device_keys set
    window_count=case when received >= device.window_started + interval '60 seconds' then 1 else device.window_count+1 end,
    window_started=case when received >= device.window_started + interval '60 seconds' then received else device.window_started end
    where machine_id=p_machine;

  insert into public.machine_readings(id,machine_id,volume_ml,source,recorded_at)
    values(p_reading,p_machine,p_volume,'device',received) on conflict(id) do nothing;
  if found then
    update public.machines set connection_verified_at=greatest(connection_verified_at,received) where id=p_machine;
    return jsonb_build_object('status','created','recorded_at',received);
  end if;
  select * into previous from public.machine_readings where id=p_reading and machine_id=p_machine and source='device';
  if found and previous.volume_ml=p_volume then
    return jsonb_build_object('status','duplicate','recorded_at',previous.recorded_at);
  end if;
  return jsonb_build_object('status','conflict');
end
$$;
revoke all on function public.ingest_machine_device_reading(uuid,text,uuid,integer) from public,anon,authenticated,service_role;
grant execute on function public.ingest_machine_device_reading(uuid,text,uuid,integer) to service_role;

commit;
