-- "Voy en camino" and meeting points (D36).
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
begin;
-- Ana starts a trip in her circle; Beto (same circle) sees it, Eva (outside) does not.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
insert into public.trips (user_id, circle_id, dest_name, dest_lat, dest_lng, eta) values
  ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000001', 'Casa',
   18.48, -69.93, now() + interval '20 minutes');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select count(*) from public.trips) = 1, 'circle mates see the trip');
update public.trips set dest_name = 'X' where user_id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.expect((select dest_name from public.trips) = 'Casa', 'nobody else changes my trip');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect((select count(*) from public.trips) = 0, 'outsiders do not see it');
select pg_temp.expect_error(
  $$insert into public.trips (user_id, circle_id, dest_name, dest_lat, dest_lng) values
    ('00000000-0000-0000-0000-00000000000e', '10000000-0000-0000-0000-000000000001', 'X', 1, 1)$$,
  'cannot show a trip in a circle you are not in');

-- Paused for everyone: the trip is hidden too.
reset role;
update public.profiles set sharing_paused_until = 'infinity'
  where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select count(*) from public.trips) = 0, 'a paused person shows no trip');
reset role;
update public.profiles set sharing_paused_until = null
  where id = '00000000-0000-0000-0000-00000000000a';

-- Meeting point: Beto sets it, Ana sees it and can clear it, Eva cannot see it.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
insert into public.meeting_points (circle_id, name, lat, lng, set_by, expires_at) values
  ('10000000-0000-0000-0000-000000000001', 'Punto de encuentro', 18.5, -69.9,
   '00000000-0000-0000-0000-00000000000b', now() + interval '12 hours');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect((select count(*) from public.meeting_points) = 1,
  'the circle sees its meeting point');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect((select count(*) from public.meeting_points) = 0,
  'outsiders do not see it');
select pg_temp.expect_error(
  $$insert into public.meeting_points (circle_id, name, lat, lng, set_by, expires_at) values
    ('10000000-0000-0000-0000-000000000001', 'X', 1, 1,
     '00000000-0000-0000-0000-00000000000e', now() + interval '1 hour')$$,
  'only circle members set it');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect_error(
  $$insert into public.meeting_points (circle_id, name, lat, lng, set_by, expires_at) values
    ('10000000-0000-0000-0000-000000000001', 'X', 1, 1,
     '00000000-0000-0000-0000-00000000000a', now() + interval '3 days')
    on conflict (circle_id) do update set expires_at = excluded.expires_at$$,
  'a meeting point lasts at most a day');
delete from public.meeting_points where circle_id = '10000000-0000-0000-0000-000000000001';
select pg_temp.expect((select count(*) from public.meeting_points) = 0,
  'anyone in the circle clears it');
rollback;
