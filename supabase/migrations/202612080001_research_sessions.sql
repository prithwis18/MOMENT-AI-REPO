begin;

create table public.research_sessions (
  id uuid not null,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  research_code text not null check (research_code ~ '^[A-Z0-9][A-Z0-9-]{2,31}$'),
  created_at timestamptz not null default now(),
  primary key (owner_id, id)
);

create table public.research_readings (
  id uuid not null,
  session_id uuid not null,
  owner_id uuid not null default auth.uid(),
  observed_at timestamptz not null default now(),
  recorded_at timestamptz not null default now(),
  volume_ml integer not null check (volume_ml between 0 and 10000),
  source text not null default 'simulated' check (source = 'simulated'),
  primary key (owner_id, session_id, id),
  foreign key (owner_id, session_id) references public.research_sessions(owner_id, id) on delete cascade,
  constraint research_reading_time check (
    observed_at >= timestamptz '2000-01-01 00:00:00+00'
    and observed_at <= recorded_at + interval '5 minutes'
  )
);

create index research_sessions_owner_history
  on public.research_sessions (owner_id, created_at desc, id desc);
create index research_readings_session_history
  on public.research_readings (owner_id, session_id, observed_at desc, id desc);

alter table public.research_sessions enable row level security;
alter table public.research_readings enable row level security;

revoke all on public.research_sessions, public.research_readings from public, anon, authenticated;
grant select on public.research_sessions, public.research_readings to authenticated;
grant insert (id, research_code) on public.research_sessions to authenticated;
grant insert (id, session_id, observed_at, volume_ml) on public.research_readings to authenticated;

create policy sessions_select_own on public.research_sessions
  for select to authenticated using (owner_id = (select auth.uid()));
create policy sessions_insert_own on public.research_sessions
  for insert to authenticated with check (owner_id = (select auth.uid()));

create policy readings_select_own on public.research_readings
  for select to authenticated using (
    owner_id = (select auth.uid()) and exists (
      select 1 from public.research_sessions s
      where s.id = research_readings.session_id and s.owner_id = research_readings.owner_id
    )
  );
create policy readings_insert_own on public.research_readings
  for insert to authenticated with check (
    owner_id = (select auth.uid()) and exists (
      select 1 from public.research_sessions s
      where s.id = research_readings.session_id and s.owner_id = research_readings.owner_id
    )
  );

commit;
