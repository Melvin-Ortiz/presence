-- Birth year from the sign-up form: saved with the account, owner-only, junk ignored.
create function pg_temp.expect(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is distinct from true then raise exception 'FAIL: %', msg; end if;
  raise notice 'ok - %', msg;
end;
$$;

begin;
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000d1', 'elena@example.com',
   '{"display_name": "Elena", "birth_year": "1990"}'),
  ('00000000-0000-0000-0000-0000000000d2', 'fede@example.com',
   format('{"display_name": "Fede", "birth_year": "%s"}',
          extract(year from now())::int - 15)::jsonb),
  ('00000000-0000-0000-0000-0000000000d3', 'gabi@example.com',
   '{"display_name": "Gabi", "birth_year": "19x0; drop table"}'),
  ('00000000-0000-0000-0000-0000000000d4', 'hugo@example.com',
   '{"display_name": "Hugo", "birth_year": "1800"}'),
  ('00000000-0000-0000-0000-0000000000d5', 'ines@example.com', '{"display_name": "Inés"}');

select pg_temp.expect(
  (select birth_year from public.profile_private
   where user_id = '00000000-0000-0000-0000-0000000000d1') = 1990,
  'sign-up saves the birth year in the private profile');
select pg_temp.expect(
  (select not discoverable and message_policy <> 'everyone' from public.privacy_settings
   where user_id = '00000000-0000-0000-0000-0000000000d2'),
  'a minor signing up gets the tightened privacy settings at once');
select pg_temp.expect(
  not exists (select 1 from public.profile_private where user_id in (
    '00000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000d4',
    '00000000-0000-0000-0000-0000000000d5')),
  'invalid, out-of-range or missing years are ignored');
select pg_temp.expect(
  exists (select 1 from public.profiles where id = '00000000-0000-0000-0000-0000000000d3'),
  'a bad year never blocks the sign-up');

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000d2', true);
select pg_temp.expect((select count(*) from public.profile_private) = 1,
  'each person only sees their own birth year');
rollback;
