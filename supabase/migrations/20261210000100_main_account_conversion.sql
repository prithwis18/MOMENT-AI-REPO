begin;

create table moment_private.main_account_conversions (
  account_id uuid primary key references auth.users(id) on delete cascade,
  converted_at timestamptz not null
);
alter table moment_private.main_account_conversions enable row level security;
revoke all on moment_private.main_account_conversions from public, anon, authenticated, service_role;

create function moment_private.moment_session_allowed(allow_recovery boolean default false)
returns boolean language plpgsql stable security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  claims jsonb := auth.jwt();
  cutover timestamptz;
  session_id text := claims->>'session_id';
begin
  if caller is null then return false; end if;
  select converted_at into cutover from moment_private.main_account_conversions where account_id=caller;
  if not found then return not allow_recovery; end if;
  if session_id is null or session_id !~ '^[[:xdigit:]]{8}-[[:xdigit:]]{4}-[[:xdigit:]]{4}-[[:xdigit:]]{4}-[[:xdigit:]]{12}$' or
     claims->>'is_anonymous' = 'true' or claims #>> '{app_metadata,moment_main_account}' is distinct from 'true' then
    return false;
  end if;
  return exists(select 1 from auth.sessions s where s.id=session_id::uuid and s.user_id=caller
      and s.created_at >= cutover and (s.not_after is null or s.not_after > now()))
    and jsonb_path_exists(coalesce(claims->'amr','[]'::jsonb),
      '$[*] ? (@.method == $method && @.timestamp > $cutover)',
      jsonb_build_object('method',case when allow_recovery then 'recovery' else 'password' end,
        'cutover',floor(extract(epoch from cutover))));
end
$$;
revoke all on function moment_private.moment_session_allowed(boolean) from public, anon, authenticated, service_role;
grant execute on function moment_private.moment_session_allowed(boolean) to authenticated;

create function public.moment_account_session_allowed() returns boolean
language sql stable security definer set search_path = ''
as $$ select moment_private.moment_session_allowed(false); $$;
create function public.moment_main_recovery_allowed() returns boolean
language sql stable security definer set search_path = ''
as $$ select moment_private.moment_session_allowed(true); $$;
revoke all on function public.moment_account_session_allowed(), public.moment_main_recovery_allowed() from public, anon, authenticated, service_role;
grant execute on function public.moment_account_session_allowed(), public.moment_main_recovery_allowed() to authenticated;

create function moment_private.is_current_main_owner() returns boolean
language sql stable security definer set search_path = ''
as $$ select moment_private.moment_session_allowed(false) and exists (
  select 1 from moment_private.main_account_conversions where account_id=auth.uid()); $$;
revoke all on function moment_private.is_current_main_owner() from public,anon,authenticated,service_role;
grant execute on function moment_private.is_current_main_owner() to authenticated;

grant update(research_code), delete on public.research_sessions to authenticated;
create policy main_owner_session_update on public.research_sessions for update to authenticated
  using (owner_id=(select auth.uid()) and (select moment_private.is_current_main_owner()))
  with check (owner_id=(select auth.uid()) and (select moment_private.is_current_main_owner()));
create policy main_owner_session_delete on public.research_sessions for delete to authenticated
  using (owner_id=(select auth.uid()) and (select moment_private.is_current_main_owner()));

-- Restrictive predicates add a session requirement to existing owner policies.
do $$
declare resource text;
begin
  foreach resource in array array['profiles','machines','calibration_records','machine_reports','machine_readings',
    'research_sessions','research_readings','research_preferences','machine_observation_viewers','machine_observations'] loop
    execute format('create policy current_main_session on public.%I as restrictive for all to authenticated using ((select moment_private.moment_session_allowed(false))) with check ((select moment_private.moment_session_allowed(false)))',resource);
  end loop;
end
$$;

-- SECURITY DEFINER entry points need the same check independently of RLS.
alter function public.manage_machine_device_key(uuid,text,text) set schema moment_private;
alter function public.delete_own_moment_account() set schema moment_private;
revoke execute on function moment_private.manage_machine_device_key(uuid,text,text), moment_private.delete_own_moment_account() from authenticated;
create function public.manage_machine_device_key(p_machine uuid,p_operation text,p_hash text default null)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not moment_private.moment_session_allowed(false) then return false; end if;
  return moment_private.manage_machine_device_key(p_machine,p_operation,p_hash);
end $$;
create function public.delete_own_moment_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not moment_private.moment_session_allowed(false) then raise exception 'Current password session required' using errcode='42501'; end if;
  perform moment_private.delete_own_moment_account();
end $$;
revoke all on function public.manage_machine_device_key(uuid,text,text), public.delete_own_moment_account() from public, anon, authenticated, service_role;
grant execute on function public.manage_machine_device_key(uuid,text,text), public.delete_own_moment_account() to authenticated;

-- Existing browser grants cannot reverse a completed conversion. This also
-- protects against an old deployment's demo fixture provisioning code.
create function moment_private.prevent_main_account_demotion() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.is_demo and exists(select 1 from moment_private.main_account_conversions where account_id=new.id) then
    raise exception 'Main account cannot be marked as a public fixture' using errcode='42501';
  end if;
  return new;
end $$;
revoke all on function moment_private.prevent_main_account_demotion() from public, anon, authenticated, service_role;
create trigger prevent_main_account_demotion before update of is_demo on public.profiles
for each row execute function moment_private.prevent_main_account_demotion();

create function public.convert_moment_demo_to_main(p_account uuid,p_bcrypt text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  account auth.users%rowtype;
  cutover timestamptz;
begin
  if p_bcrypt is null or p_bcrypt !~ '^\$2[ab]\$12\$[./A-Za-z0-9]{53}$' then
    raise exception 'A bcrypt cost-12 hash is required';
  end if;
  select * into account from auth.users where id=p_account for update;
  if not found or account.email_confirmed_at is null or coalesce(account.email,'') = '' or
     coalesce(account.raw_app_meta_data->>'moment_demo_fixture','false') <> 'true' or
     p_bcrypt = account.encrypted_password or nullif(account.phone,'') is not null or
     exists(select 1 from auth.identities where user_id=p_account and provider <> 'email') then
    raise exception 'Conversion requires the confirmed email-only MOMENT demo fixture';
  end if;

  update public.profiles set is_demo=false,display_name='Main Account' where id=p_account and is_demo;
  if not found then raise exception 'The account is not an eligible read-only demo'; end if;
  update auth.users set encrypted_password=p_bcrypt,
    raw_app_meta_data=(coalesce(raw_app_meta_data,'{}'::jsonb)-'moment_demo_fixture') || '{"moment_main_account":true}'::jsonb,
    confirmation_token='',confirmation_sent_at=null,recovery_token='',recovery_sent_at=null,
    email_change='',email_change_token_current='',email_change_token_new='',email_change_sent_at=null,email_change_confirm_status=0,
    phone_change='',phone_change_token='',phone_change_sent_at=null,reauthentication_token='',reauthentication_sent_at=null,
    updated_at=clock_timestamp() where id=p_account;

  delete from auth.refresh_tokens where user_id=p_account::text;
  delete from auth.sessions where user_id=p_account;
  delete from auth.one_time_tokens where user_id=p_account;
  delete from auth.flow_state where user_id=p_account;
  delete from auth.mfa_factors where user_id=p_account;
  delete from moment_private.machine_device_keys k using public.machines m where k.machine_id=m.id and m.owner_id=p_account;
  update public.machines set connection_verified_at=null where owner_id=p_account;

  cutover := clock_timestamp();
  insert into moment_private.main_account_conversions(account_id,converted_at) values(p_account,cutover);
end $$;
revoke all on function public.convert_moment_demo_to_main(uuid,text) from public, anon, authenticated, service_role;
grant execute on function public.convert_moment_demo_to_main(uuid,text) to service_role;

commit;
