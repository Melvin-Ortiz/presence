-- Social phase 3: usernames, bios, profile visibility, people search, minors.
-- (Since phase 4 the birth year lives in profile_private, readable only by its owner.)
-- Fixtures: Ana (a) and Beto (b) share "Nosotros"; Eva (e) is an outsider. Fran (…11), Gus (…12)
-- and Hugo (…13) have no circle.
create function pg_temp.act_as(u uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claim.sub', u::text, true);
end;
$$;
create function pg_temp.expect(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is distinct from true then raise exception 'FAIL: %', msg; end if;
  raise notice 'ok - %', msg;
end;
$$;
create function pg_temp.expect_error(stmt text, pattern text, msg text) returns void
language plpgsql as $$
begin
  execute stmt;
  raise exception 'FAIL: % (no error raised)', msg;
exception when others then
  if sqlerrm like 'FAIL:%' then raise; end if;
  if sqlerrm not like pattern then raise exception 'FAIL: % (got %)', msg, sqlerrm; end if;
  raise notice 'ok - % (%)', msg, sqlerrm;
end;
$$;

begin;
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000011', 'fran@example.com', '{"display_name":"Fran Núñez"}'),
  ('00000000-0000-0000-0000-000000000012', 'gus@example.com', '{"display_name":"Gus"}'),
  ('00000000-0000-0000-0000-000000000013', 'hugo@example.com', '{"display_name":"Hugo"}');

-- Usernames ---------------------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-000000000011');
select pg_temp.expect(public.username_status('fran') = 'available', 'a free username is available');
select pg_temp.expect(public.username_status('Fr') = 'invalid', 'too short is invalid');
select pg_temp.expect(public.username_status('.fran') = 'invalid', 'no dot at the start');
select pg_temp.expect(public.username_status('fr..an') = 'invalid', 'no double dots');
select pg_temp.expect(public.username_status('fran ñ') = 'invalid', 'no spaces or accents');
select pg_temp.expect(public.username_status('Soporte') = 'reserved', 'reserved names are refused');
update public.profiles set username = 'Fran.Nunez' where id = '00000000-0000-0000-0000-000000000011';
select pg_temp.expect(
  (select username from public.profiles where id = '00000000-0000-0000-0000-000000000011') = 'fran.nunez',
  'usernames are stored in lowercase');
select pg_temp.expect(public.username_status('fran.nunez') = 'mine', 'my own username reads as mine');
select pg_temp.expect_error(
  $q$update public.profiles set username = 'otro' where id = '00000000-0000-0000-0000-000000000011'$q$,
  '%username_cooldown%', 'a username can change once every 14 days');
select pg_temp.expect_error(
  $q$update public.profiles set username = 'admin' where id = '00000000-0000-0000-0000-000000000011'$q$,
  '%username_reserved%', 'reserved names cannot be taken directly either');

select pg_temp.act_as('00000000-0000-0000-0000-000000000012');
select pg_temp.expect(public.username_status('FRAN.NUNEZ') = 'taken', 'a used username is taken (any case)');
select pg_temp.expect_error(
  $q$update public.profiles set username = 'fran.nunez' where id = '00000000-0000-0000-0000-000000000012'$q$,
  '%profiles_username_key%', 'two people cannot share a username');
select pg_temp.expect_error(
  $q$update public.profiles set bio = repeat('x', 161) where id = '00000000-0000-0000-0000-000000000012'$q$,
  '%profiles_bio_length%', 'a bio has at most 160 characters');
update public.profiles set username = 'gus', bio = '  Hola  ' where id = '00000000-0000-0000-0000-000000000012';
select pg_temp.expect(
  (select bio from public.profiles where id = '00000000-0000-0000-0000-000000000012') = 'Hola',
  'the bio is trimmed');

-- Birth year and search eligibility ---------------------------------------------------------------
select pg_temp.expect_error(
  $q$update public.privacy_settings set discoverable = true where user_id = '00000000-0000-0000-0000-000000000012'$q$,
  '%search_requires_adult%', 'search needs a birth year that makes you an adult');
insert into public.profile_private (user_id, birth_year)
  values ('00000000-0000-0000-0000-000000000012', extract(year from now())::int - 30);
update public.privacy_settings set discoverable = true, profile_visibility = 'public'
  where user_id = '00000000-0000-0000-0000-000000000012';
select pg_temp.expect_error(
  $q$update public.profile_private set birth_year = 1990 where user_id = '00000000-0000-0000-0000-000000000012'$q$,
  '%birth_year_locked%', 'the birth year cannot be changed once set');

select pg_temp.act_as('00000000-0000-0000-0000-000000000011');
insert into public.profile_private (user_id, birth_year)
  values ('00000000-0000-0000-0000-000000000011', extract(year from now())::int - 40);
update public.privacy_settings set discoverable = true
  where user_id = '00000000-0000-0000-0000-000000000011';

-- Minors ------------------------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-000000000013');
update public.privacy_settings set profile_visibility = 'public', message_policy = 'everyone'
  where user_id = '00000000-0000-0000-0000-000000000013';
update public.profiles set username = 'hugo' where id = '00000000-0000-0000-0000-000000000013';
insert into public.profile_private (user_id, birth_year)
  values ('00000000-0000-0000-0000-000000000013', extract(year from now())::int - 15);
select pg_temp.expect(
  (select profile_visibility = 'friends' and message_policy = 'friends'
   from public.privacy_settings where user_id = '00000000-0000-0000-0000-000000000013'),
  'setting a minor''s birth year tightens their settings at once');
select pg_temp.expect_error(
  $q$update public.privacy_settings set discoverable = true where user_id = '00000000-0000-0000-0000-000000000013'$q$,
  '%search_requires_adult%', 'a minor cannot appear in search');
update public.privacy_settings set profile_visibility = 'public', message_policy = 'everyone'
  where user_id = '00000000-0000-0000-0000-000000000013';
select pg_temp.expect(
  (select profile_visibility = 'friends' and message_policy = 'friends'
   from public.privacy_settings where user_id = '00000000-0000-0000-0000-000000000013'),
  'a minor''s profile is never public and strangers cannot write to them');

-- Search ------------------------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect(
  (select count(*) from public.search_people('fr')) = 1
  and (select username from public.search_people('fr')) = 'fran.nunez',
  'a username prefix finds a discoverable person');
select pg_temp.expect(
  (select display_name from public.search_people('nuñez')) = 'Fran Núñez',
  'part of the display name finds them too');
select pg_temp.expect(
  (select display_name from public.search_people('@gus')) = 'Gus',
  'an @ before the username is ignored');
select pg_temp.expect(
  (select avatar_url is null from public.search_people('fran')),
  'a friends-only profile shows no photo in search');
select pg_temp.expect(
  not exists (select 1 from public.search_people('hugo')),
  'minors never appear in search');
select pg_temp.expect(
  not exists (select 1 from public.search_people('beto')),
  'people who did not opt in never appear');
select pg_temp.expect(
  not exists (select 1 from public.search_people('e')),
  'one letter is not a search');
select pg_temp.expect(
  not exists (select 1 from public.search_people('eva')),
  'I never find myself');
select pg_temp.expect(
  not exists (select 1 from public.search_people('fran', 5)),
  'search stops after 5 pages (100 results)');
select pg_temp.expect(
  not exists (
    select 1 from information_schema.parameters
    where specific_schema = 'public' and specific_name like 'search_people%'
      and parameter_mode = 'OUT' and parameter_name in ('email', 'phone')
  ),
  'search_people never returns email or phone');

-- Profiles ----------------------------------------------------------------------------------------
select pg_temp.expect(
  (select bio = 'Hola' and full_view and relationship = 'none' and message_permission = 'closed'
   from public.get_profile('00000000-0000-0000-0000-000000000012')),
  'a public profile shows the bio to anyone; messages follow the policy');
select pg_temp.expect(
  (select bio is null and avatar_url is null and not full_view and username = 'fran.nunez'
   from public.get_profile('00000000-0000-0000-0000-000000000011')),
  'a friends-only profile shows strangers only name and username');
select pg_temp.act_as('00000000-0000-0000-0000-000000000011');
update public.privacy_settings set profile_visibility = 'private'
  where user_id = '00000000-0000-0000-0000-000000000011';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect_error(
  $q$select * from public.get_profile('00000000-0000-0000-0000-000000000011')$q$,
  '%not_found%', 'a private profile cannot be opened by strangers');
select pg_temp.expect(
  not exists (select 1 from public.search_people('fran')),
  'and private profiles leave search');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect(
  (select full_view and shared_circles = 1 and message_permission = 'allowed'
   from public.get_profile('00000000-0000-0000-0000-00000000000b')),
  'circle mates see everything');

-- Blocks ------------------------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-000000000012');
select public.block_user('00000000-0000-0000-0000-00000000000e');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect(
  not exists (select 1 from public.search_people('gus')),
  'someone who blocked me disappears from my search');
select pg_temp.expect_error(
  $q$select * from public.get_profile('00000000-0000-0000-0000-000000000012')$q$,
  '%not_found%', 'and their profile reads as not found');

-- Rate limit --------------------------------------------------------------------------------------
reset role;
insert into private.search_log (user_id)
  select '00000000-0000-0000-0000-00000000000e' from generate_series(1, 30);
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect_error(
  $q$select * from public.search_people('gus')$q$,
  '%rate_limited%', 'more than 30 searches a minute is refused (anti scraping)');
select pg_temp.expect_error(
  $q$select public.username_status('cualquiera')$q$,
  '%rate_limited%', 'so is checking usernames');
select pg_temp.expect(
  has_table_privilege('authenticated', 'private.search_log', 'select') is false,
  'clients cannot read the search log');
rollback;
