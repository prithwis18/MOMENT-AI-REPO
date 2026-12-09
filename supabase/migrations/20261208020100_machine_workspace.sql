begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) between 1 and 80),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
grant select on public.profiles to authenticated;
grant update(display_name) on public.profiles to authenticated;
create policy profile_select on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profile_update on public.profiles for update to authenticated
  using (id = (select auth.uid()) and not is_demo)
  with check (id = (select auth.uid()) and not is_demo);

create function moment_private.create_machine_profile() returns trigger
language plpgsql security definer set search_path = ''
as $body$
begin
  insert into public.profiles(id,display_name,created_at)
  values (new.id,nullif(btrim(left(new.raw_user_meta_data->>'display_name',80)),''),new.created_at);
  return new;
end
$body$;
revoke all on function moment_private.create_machine_profile() from public, anon, authenticated;
create trigger create_machine_profile after insert on auth.users
  for each row execute function moment_private.create_machine_profile();
insert into public.profiles(id,display_name,created_at)
select id,nullif(btrim(left(raw_user_meta_data->>'display_name',80)),''),created_at from auth.users
on conflict (id) do nothing;

create table public.machines (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  serial text not null check (char_length(btrim(serial)) between 1 and 64),
  location text check (char_length(location) <= 120),
  public_code text not null unique default replace(gen_random_uuid()::text,'-','') check (public_code ~ '^[0-9a-f]{32}$'),
  connection_verified_at timestamptz,
  created_at timestamptz not null default now(),
  unique(owner_id, serial)
);
create index machines_owner_created on public.machines(owner_id,created_at desc);

create table public.calibration_records (
  id uuid primary key default gen_random_uuid(),
  machine_id uuid not null references public.machines(id) on delete cascade,
  calibrated_at timestamptz not null default now(),
  performed_by uuid not null default auth.uid(),
  result text not null check (result in ('pass','fail','adjusted')),
  notes text check (char_length(notes) <= 2000),
  next_due_at date,
  check (next_due_at is null or next_due_at >= (calibrated_at at time zone 'UTC')::date)
);
create index calibration_machine_time on public.calibration_records(machine_id,calibrated_at desc);

create table public.machine_reports (
  id uuid primary key default gen_random_uuid(),
  machine_id uuid not null references public.machines(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 100),
  summary text not null check (char_length(btrim(summary)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index reports_machine_time on public.machine_reports(machine_id,created_at desc);

create table public.machine_readings (
  id uuid primary key default gen_random_uuid(),
  machine_id uuid not null references public.machines(id) on delete cascade,
  volume_ml integer not null check (volume_ml between 0 and 10000),
  recorded_at timestamptz not null default now(),
  source text not null default 'simulated' check (source in ('simulated','device'))
);
create index readings_machine_time on public.machine_readings(machine_id,recorded_at desc);

alter table public.machines enable row level security;
alter table public.calibration_records enable row level security;
alter table public.machine_reports enable row level security;
alter table public.machine_readings enable row level security;
revoke all on public.machines,public.calibration_records,public.machine_reports,public.machine_readings from public,anon,authenticated;
grant select,delete on public.machines,public.calibration_records,public.machine_reports,public.machine_readings to authenticated;
grant insert (id,name,serial,location),update (name,serial,location,public_code) on public.machines to authenticated;
grant insert (id,machine_id,result,notes,next_due_at),update (result,notes,next_due_at) on public.calibration_records to authenticated;
grant insert (id,machine_id,title,summary),update (title,summary) on public.machine_reports to authenticated;
grant insert (id,machine_id,volume_ml),update (volume_ml) on public.machine_readings to authenticated;

create policy machines_owner on public.machines for all to authenticated
using (owner_id=(select auth.uid())) with check (owner_id=(select auth.uid()));

create policy calibration_owner on public.calibration_records for all to authenticated
using (exists(select 1 from public.machines m where m.id=machine_id and m.owner_id=(select auth.uid())))
with check (exists(select 1 from public.machines m where m.id=machine_id and m.owner_id=(select auth.uid())) and performed_by=(select auth.uid()));
create policy reports_owner on public.machine_reports for all to authenticated
using (exists(select 1 from public.machines m where m.id=machine_id and m.owner_id=(select auth.uid())))
with check (exists(select 1 from public.machines m where m.id=machine_id and m.owner_id=(select auth.uid())));
create policy readings_machine_select on public.machine_readings for select to authenticated
using (exists(select 1 from public.machines m where m.id=machine_id and m.owner_id=(select auth.uid())));
create policy readings_simulation_write on public.machine_readings for all to authenticated
using (source='simulated' and exists(select 1 from public.machines m where m.id=machine_id and m.owner_id=(select auth.uid())))
with check (source='simulated' and exists(select 1 from public.machines m where m.id=machine_id and m.owner_id=(select auth.uid())));

do $block$
declare table_name text; verb text; gate constant text := 'not coalesce((select p.is_demo from public.profiles p where p.id=(select auth.uid())),true) and coalesce((select auth.jwt()->>''is_anonymous''),''false'') <> ''true''';
begin
  foreach table_name in array array['machines','calibration_records','machine_reports','machine_readings','research_sessions','research_readings','research_preferences'] loop
    foreach verb in array array['insert','update','delete'] loop
      execute format('create policy %I on public.%I as restrictive for %s to authenticated %s %s',
        'normal_account_'||verb,table_name,verb,
        case when verb <> 'insert' then format('using (%s)',gate) else '' end,
        case when verb <> 'delete' then format('with check (%s)',gate) else '' end);
    end loop;
  end loop;
end
$block$;

create function moment_private.rotate_machine_code() returns trigger language plpgsql set search_path=''
as $body$ begin new.public_code := replace(gen_random_uuid()::text,'-',''); return new; end $body$;
revoke all on function moment_private.rotate_machine_code() from public,anon,authenticated;
create trigger rotate_machine_code before update of public_code on public.machines
for each row execute function moment_private.rotate_machine_code();

commit;
