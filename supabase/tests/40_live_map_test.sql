-- Phase 3: location uploads (retries, newest wins) and pause privacy.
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
create function pg_temp.expect_error(stmt text, msg text) returns void language plpgsql as $$
begin
  execute stmt;
  raise exception 'FAIL: % (no error raised)', msg;
exception when others then
  if sqlerrm like 'FAIL:%' then raise; end if;
  raise notice 'ok - % (%)', msg, sqlerrm;
end;
$$;

-- Ana (a) and Beto (b) share a circle; Eva (e) is outside it.
begin;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');

-- A retried batch does not duplicate history (client uses ON CONFLICT DO NOTHING).
insert into public.location_history (user_id, lat, lng, recorded_at) values
  ('00000000-0000-0000-0000-00000000000a', 1, 1, '2026-12-07 09:00:00+00'),
  ('00000000-0000-0000-0000-00000000000a', 1, 1, '2026-12-07 09:01:00+00')
on conflict (user_id, recorded_at) do nothing;
insert into public.location_history (user_id, lat, lng, recorded_at) values
  ('00000000-0000-0000-0000-00000000000a', 1, 1, '2026-12-07 09:01:00+00'),
  ('00000000-0000-0000-0000-00000000000a', 1, 1, '2026-12-07 09:02:00+00')
on conflict (user_id, recorded_at) do nothing;
select pg_temp.expect(
  (select count(*) from public.location_history
   where user_id = '00000000-0000-0000-0000-00000000000a'
     and recorded_at between '2026-12-07 09:00:00+00' and '2026-12-07 09:02:00+00') = 3,
  'retried history batch is stored once');

-- Upsert of live location: newer wins, older is ignored.
insert into public.live_locations (user_id, lat, lng, recorded_at)
values ('00000000-0000-0000-0000-00000000000a', 10, 10, now() + interval '1 minute')
on conflict (user_id) do update set lat = excluded.lat, lng = excluded.lng,
  recorded_at = excluded.recorded_at;
insert into public.live_locations (user_id, lat, lng, recorded_at)
values ('00000000-0000-0000-0000-00000000000a', 20, 20, now() - interval '1 hour')
on conflict (user_id) do update set lat = excluded.lat, lng = excluded.lng,
  recorded_at = excluded.recorded_at;
select pg_temp.expect(
  (select lat from public.live_locations where user_id = '00000000-0000-0000-0000-00000000000a') = 10,
  'an older upsert never replaces a newer live location');

-- Precision guard: a cell-tower fix (500 m) or an impossible jump does not replace a recent
-- good fix; after 10 minutes without one, a rough fix is shown.
insert into public.live_locations (user_id, lat, lng, accuracy_m, recorded_at)
values ('00000000-0000-0000-0000-00000000000a', 18.4020, -70.1050, 20, now() + interval '2 minutes')
on conflict (user_id) do update set lat = excluded.lat, lng = excluded.lng,
  accuracy_m = excluded.accuracy_m, recorded_at = excluded.recorded_at;
insert into public.live_locations (user_id, lat, lng, accuracy_m, recorded_at)
values ('00000000-0000-0000-0000-00000000000a', 18.3986, -70.1082, 500, now() + interval '3 minutes')
on conflict (user_id) do update set lat = excluded.lat, lng = excluded.lng,
  accuracy_m = excluded.accuracy_m, recorded_at = excluded.recorded_at;
select pg_temp.expect(
  (select accuracy_m from public.live_locations where user_id = '00000000-0000-0000-0000-00000000000a') = 20,
  'a 500 m fix does not replace a recent precise one');
insert into public.live_locations (user_id, lat, lng, accuracy_m, recorded_at)
values ('00000000-0000-0000-0000-00000000000a', 18.5000, -70.1050, 60, now() + interval '3 minutes')
on conflict (user_id) do update set lat = excluded.lat, lng = excluded.lng,
  accuracy_m = excluded.accuracy_m, recorded_at = excluded.recorded_at;
select pg_temp.expect(
  (select lat from public.live_locations where user_id = '00000000-0000-0000-0000-00000000000a') = 18.4020,
  'an 11 km jump in one minute is ignored');
insert into public.live_locations (user_id, lat, lng, accuracy_m, recorded_at)
values ('00000000-0000-0000-0000-00000000000a', 18.4030, -70.1050, 15, now() + interval '4 minutes')
on conflict (user_id) do update set lat = excluded.lat, lng = excluded.lng,
  accuracy_m = excluded.accuracy_m, recorded_at = excluded.recorded_at;
select pg_temp.expect(
  (select lat from public.live_locations where user_id = '00000000-0000-0000-0000-00000000000a') = 18.4030,
  'a precise nearby fix still moves the person');
insert into public.live_locations (user_id, lat, lng, accuracy_m, recorded_at)
values ('00000000-0000-0000-0000-00000000000a', 18.3986, -70.1082, 500, now() + interval '20 minutes')
on conflict (user_id) do update set lat = excluded.lat, lng = excluded.lng,
  accuracy_m = excluded.accuracy_m, recorded_at = excluded.recorded_at;
select pg_temp.expect(
  (select accuracy_m from public.live_locations where user_id = '00000000-0000-0000-0000-00000000000a') = 500,
  'after 10 minutes without a good fix, a rough one is shown');

select pg_temp.expect_error(
  $$insert into public.live_locations (user_id, lat, lng, recorded_at)
    values ('00000000-0000-0000-0000-00000000000b', 0, 0, now())
    on conflict (user_id) do update set lat = excluded.lat$$,
  'nobody can upload a location for someone else');

-- Pause: Beto stops seeing Ana's location but still sees she is paused.
update public.profiles set sharing_paused_until = 'infinity'
where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(
  not exists (select 1 from public.live_locations
              where user_id = '00000000-0000-0000-0000-00000000000a'),
  'paused location is hidden from the circle');
select pg_temp.expect(
  (select sharing_paused_until from public.profiles
   where id = '00000000-0000-0000-0000-00000000000a') = 'infinity',
  'the circle can see that the person paused');

-- A pause that already ended shows the location again.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
update public.profiles set sharing_paused_until = now() - interval '1 minute'
where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(
  exists (select 1 from public.live_locations
          where user_id = '00000000-0000-0000-0000-00000000000a'),
  'location is visible again after the pause ends');

-- Outsider sees neither the location nor the profile.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect(
  not exists (select 1 from public.live_locations
              where user_id = '00000000-0000-0000-0000-00000000000a')
  and not exists (select 1 from public.profiles
                  where id = '00000000-0000-0000-0000-00000000000a'),
  'outsider cannot read the location or the profile');
rollback;

select pg_temp.expect(
  exists (select 1 from pg_publication_tables
          where pubname = 'supabase_realtime' and tablename = 'profiles'),
  'profiles changes are published to Realtime');
