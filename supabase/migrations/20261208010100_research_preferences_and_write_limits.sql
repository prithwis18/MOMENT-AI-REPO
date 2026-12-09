begin;

create table public.research_preferences (
  owner_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  threshold integer not null check (threshold between 100 and 1000),
  units text not null check (units in ('mL', 'L')),
  theme_preference text not null check (theme_preference in ('light', 'dark', 'system')),
  notifications boolean not null
);

alter table public.research_preferences enable row level security;
revoke all on public.research_preferences from public, anon, authenticated;
grant select on public.research_preferences to authenticated;
grant insert (threshold, units, theme_preference, notifications) on public.research_preferences to authenticated;
grant update (threshold, units, theme_preference, notifications) on public.research_preferences to authenticated;

create policy preferences_select_own on public.research_preferences
  for select to authenticated using (owner_id = (select auth.uid()));
create policy preferences_insert_own on public.research_preferences
  for insert to authenticated with check (owner_id = (select auth.uid()));
create policy preferences_update_own on public.research_preferences
  for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- Supabase anonymous accounts use the authenticated role.
create policy sessions_require_account on public.research_sessions
  as restrictive for all to authenticated
  using (coalesce((select auth.jwt() ->> 'is_anonymous'), 'false') <> 'true');
create policy readings_require_account on public.research_readings
  as restrictive for all to authenticated
  using (coalesce((select auth.jwt() ->> 'is_anonymous'), 'false') <> 'true');
create policy preferences_require_account on public.research_preferences
  as restrictive for all to authenticated
  using (coalesce((select auth.jwt() ->> 'is_anonymous'), 'false') <> 'true');

create schema moment_private;
revoke all on schema moment_private from public, anon, authenticated;

create table moment_private.research_write_windows (
  owner_id uuid not null references auth.users(id) on delete cascade,
  operation text not null,
  starts_at timestamptz not null,
  hits integer not null check (hits > 0),
  primary key (owner_id, operation)
);
alter table moment_private.research_write_windows enable row level security;
revoke all on moment_private.research_write_windows from public, anon, authenticated;

-- A private trigger accounts for successful writes made through either Next.js or the Data API.
create function moment_private.limit_research_writes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  account_id uuid := auth.uid();
  current_window timestamptz := pg_catalog.date_trunc('minute', pg_catalog.clock_timestamp(), 'UTC');
  max_hits integer := tg_argv[0]::integer;
begin
  if account_id is null then
    return new;
  end if;

  insert into moment_private.research_write_windows as bucket (owner_id, operation, starts_at, hits)
  values (account_id, tg_table_name, current_window, 1)
  on conflict (owner_id, operation) do update
  set hits = case when bucket.starts_at < excluded.starts_at then 1 else bucket.hits + 1 end,
      starts_at = greatest(bucket.starts_at, excluded.starts_at)
  where bucket.starts_at < excluded.starts_at or bucket.hits < max_hits;

  if not found then
    raise sqlstate 'PT429' using message = 'Write limit reached for this account.';
  end if;
  return new;
end;
$$;
revoke all on function moment_private.limit_research_writes() from public, anon, authenticated;

create trigger limit_session_inserts after insert on public.research_sessions
  for each row execute function moment_private.limit_research_writes('15');
create trigger limit_reading_inserts after insert on public.research_readings
  for each row execute function moment_private.limit_research_writes('120');
create trigger limit_preference_writes after insert or update on public.research_preferences
  for each row execute function moment_private.limit_research_writes('30');

commit;
