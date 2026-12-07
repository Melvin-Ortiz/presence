-- RLS tests. Each block runs as a given user and raises on any violation.
create function pg_temp.act_as(u uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claim.sub', u::text, true);
end;
$$;

create function pg_temp.expect(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is distinct from true then
    raise exception 'FAIL: %', msg;
  end if;
  raise notice 'ok - %', msg;
end;
$$;

-- Signup trigger -------------------------------------------------------------
begin;
select pg_temp.expect(
  (select display_name from public.profiles where id = '00000000-0000-0000-0000-00000000000e') = 'eva',
  'signup trigger creates profile with fallback name from email');
select pg_temp.expect(
  (select count(*) from public.notification_settings) = 3,
  'signup trigger creates a secret ntfy topic per user');
rollback;

-- Outsider (Eva) sees nothing of the circle ----------------------------------
begin;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect(
  (select array_agg(user_id) from public.live_locations) = array['00000000-0000-0000-0000-00000000000e'::uuid],
  'outsider reads only her own live location');
select pg_temp.expect((select count(*) from public.location_history) = 0,
  'outsider cannot read anyone''s location history');
select pg_temp.expect((select count(*) from public.messages) = 0,
  'outsider cannot read circle messages');
select pg_temp.expect((select count(*) from public.conversations) = 0,
  'outsider cannot see the circle conversation');
select pg_temp.expect((select count(*) from public.circles) = 0, 'outsider cannot see the circle');
select pg_temp.expect((select count(*) from public.circle_members) = 0,
  'outsider cannot list circle members');
select pg_temp.expect(
  (select array_agg(id) from public.profiles) = array['00000000-0000-0000-0000-00000000000e'::uuid],
  'outsider reads only her own profile');
select pg_temp.expect((select count(*) from public.notification_settings) = 1,
  'outsider reads only her own ntfy topic');
rollback;

begin;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
do $$
begin
  insert into public.messages (conversation_id, sender_id, body)
  values ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000e', 'intrusa');
  raise exception 'FAIL: outsider was able to post in the circle chat';
exception when insufficient_privilege then
  raise notice 'ok - outsider cannot post in the circle chat';
end;
$$;
rollback;

begin;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
do $$
begin
  insert into public.live_locations (user_id, lat, lng, recorded_at)
  values ('00000000-0000-0000-0000-00000000000a', 0, 0, now());
  raise exception 'FAIL: outsider wrote someone else''s location';
exception when insufficient_privilege or unique_violation then
  raise notice 'ok - outsider cannot write someone else''s location';
end;
$$;
update public.live_locations set lat = 0 where user_id = '00000000-0000-0000-0000-00000000000a';
reset role;
select pg_temp.expect(
  (select lat from public.live_locations where user_id = '00000000-0000-0000-0000-00000000000a') = 4.60,
  'outsider update of someone else''s location changes nothing');
rollback;

-- Circle member (Beto) -------------------------------------------------------
begin;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select count(*) from public.live_locations) = 2,
  'member reads circle-mate and own live location, not the outsider');
select pg_temp.expect((select count(*) from public.messages) = 1, 'member reads circle messages');
select pg_temp.expect((select count(*) from public.profiles) = 2, 'member reads circle-mate profile');
select pg_temp.expect(
  (select count(*) from public.location_history
     where user_id = '00000000-0000-0000-0000-00000000000a') = 0,
  'member cannot read a circle-mate''s location history');
select pg_temp.expect((select count(*) from public.notification_settings) = 1,
  'member cannot read a circle-mate''s ntfy topic');
rollback;

-- Pause hides the location from others but not from its owner --------------
begin;
update public.profiles set sharing_paused_until = 'infinity'
  where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(
  not exists (select 1 from public.live_locations where user_id = '00000000-0000-0000-0000-00000000000a'),
  'paused location is hidden from circle-mates');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect(
  exists (select 1 from public.live_locations where user_id = '00000000-0000-0000-0000-00000000000a'),
  'paused owner still sees her own location');
rollback;

begin;
update public.profiles set sharing_paused_until = now() - interval '1 second'
  where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(
  exists (select 1 from public.live_locations where user_id = '00000000-0000-0000-0000-00000000000a'),
  'expired pause shows the location again');
rollback;

-- Newest location wins --------------------------------------------------------
begin;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
insert into public.live_locations (user_id, lat, lng, recorded_at)
  values ('00000000-0000-0000-0000-00000000000a', 1, 1, now() - interval '1 hour')
  on conflict (user_id) do update set lat = excluded.lat, lng = excluded.lng,
    recorded_at = excluded.recorded_at;
select pg_temp.expect(
  (select lat from public.live_locations where user_id = '00000000-0000-0000-0000-00000000000a') = 4.60,
  'an older location never replaces a newer one');
insert into public.live_locations (user_id, lat, lng, recorded_at)
  values ('00000000-0000-0000-0000-00000000000a', 2, 2, now())
  on conflict (user_id) do update set lat = excluded.lat, lng = excluded.lng,
    recorded_at = excluded.recorded_at;
select pg_temp.expect(
  (select lat from public.live_locations where user_id = '00000000-0000-0000-0000-00000000000a') = 2,
  'a newer location replaces the stored one');
rollback;

-- Column-level protections ---------------------------------------------------
begin;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
do $$
begin
  update public.messages set sender_id = '00000000-0000-0000-0000-00000000000b';
  raise exception 'FAIL: sender_id could be rewritten';
exception when insufficient_privilege then
  raise notice 'ok - message author cannot be rewritten';
end;
$$;
rollback;

-- anon has no access at all --------------------------------------------------
begin;
set local role anon;
do $$
begin
  perform 1 from public.live_locations;
  raise exception 'FAIL: anon can read live_locations';
exception when insufficient_privilege then
  raise notice 'ok - anon cannot read live_locations';
end;
$$;
rollback;

-- Every public table has RLS enabled -----------------------------------------
select pg_temp.expect(
  not exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
  ),
  'every table in public has RLS enabled');
