-- The birth year asked in the sign-up form is saved with the account, so the profile already
-- has it (search, privacy for minors) and the person is not asked again.
-- Fires after on_auth_user_created (triggers run in name order), once the profile and its
-- privacy settings exist. An invalid or missing value is ignored: the form validates it and
-- the person can still add it later in the profile.
create function private.record_signup_birth_year() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  raw text := new.raw_user_meta_data ->> 'birth_year';
  year int;
begin
  if raw is null or raw !~ '^\d{4}$' then
    return new;
  end if;
  year := raw::int;
  if year < extract(year from now())::int - 110 or year > extract(year from now())::int then
    return new;
  end if;
  if not exists (select 1 from public.profiles where id = new.id) then
    return new;
  end if;
  insert into public.profile_private (user_id, birth_year) values (new.id, year)
    on conflict (user_id) do nothing;
  return new;
end;
$$;
revoke all on function private.record_signup_birth_year() from public;

create trigger on_auth_user_private
  after insert on auth.users
  for each row execute function private.record_signup_birth_year();
