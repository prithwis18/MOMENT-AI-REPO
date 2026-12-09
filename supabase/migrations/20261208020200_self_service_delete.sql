begin;

-- No arbitrary user ID can be supplied. Require a fresh password sign-in
-- after each confirmation to bound the lifetime of a stolen session.
create function public.delete_own_moment_account() returns void
language plpgsql security definer set search_path = ''
as $body$
declare
  caller uuid := auth.uid();
  issued_at timestamptz := to_timestamp((auth.jwt()->>'iat')::double precision);
  password_at timestamptz;
begin
  select max(to_timestamp((method->>'timestamp')::double precision)) into password_at
  from jsonb_array_elements(coalesce(auth.jwt()->'amr', '[]'::jsonb)) method
  where method->>'method' = 'password';
  if caller is null
    or coalesce(auth.jwt()->>'is_anonymous','false') = 'true'
    or issued_at is null or issued_at < now() - interval '2 minutes'
    or password_at is null or password_at < now() - interval '2 minutes'
    or not exists(select 1 from public.profiles p where p.id=caller and not p.is_demo)
  then
    raise exception 'Account deletion is unavailable' using errcode='42501';
  end if;
  delete from auth.users where id=caller;
end
$body$;
revoke all on function public.delete_own_moment_account() from public, anon, authenticated;
grant execute on function public.delete_own_moment_account() to authenticated;

commit;
