begin;

-- Self-service Auth changes also reach auth.users outside the app. Owners
-- administering this shared fixture must unmark it before credential rotation.
create function moment_private.guard_demo_auth_account() returns trigger
language plpgsql security definer set search_path = ''
as $body$
begin
  if exists(select 1 from public.profiles where id=old.id and is_demo) then
    if tg_op='DELETE' then
      raise exception 'Shared demo account cannot be deleted' using errcode='42501';
    end if;
    if old.email is distinct from new.email or old.encrypted_password is distinct from new.encrypted_password then
      raise exception 'Shared demo credentials cannot be changed' using errcode='42501';
    end if;
  end if;
  if tg_op='DELETE' then return old; end if;
  return new;
end
$body$;
revoke all on function moment_private.guard_demo_auth_account() from public,anon,authenticated;
create trigger guard_demo_auth_account before update of email,encrypted_password or delete on auth.users
for each row execute function moment_private.guard_demo_auth_account();

commit;
