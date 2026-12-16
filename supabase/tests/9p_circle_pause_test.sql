-- Pause in one circle, live in another (D33).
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
create function pg_temp.sees(viewer uuid, owner uuid) returns boolean language plpgsql as $$
begin
  perform pg_temp.act_as(viewer);
  return exists (select 1 from public.live_locations where user_id = owner);
end;
$$;

begin;
-- Ana (a) and Beto (b) share "Nosotros"; Ana and Eva (e) share "Trabajo".
reset role;
insert into public.circles (id, name, created_by) values
  ('10000000-0000-0000-0000-0000000000c2', 'Trabajo', '00000000-0000-0000-0000-00000000000a');
insert into public.circle_members (circle_id, user_id, role) values
  ('10000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000000a', 'admin'),
  ('10000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000000e', 'member');

-- Ana pauses only in "Nosotros".
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.set_circle_pause('10000000-0000-0000-0000-000000000001', 'infinity');
select pg_temp.expect(
  not pg_temp.sees('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000a'),
  'the paused circle no longer sees the location');
select pg_temp.expect(
  pg_temp.sees('00000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-00000000000a'),
  'the other circle still sees it');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(
  (select sharing_paused_until from public.circle_members
   where circle_id = '10000000-0000-0000-0000-000000000001'
     and user_id = '00000000-0000-0000-0000-00000000000a') = 'infinity',
  'the circle can see that she paused there');
select pg_temp.expect(
  pg_temp.sees('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a'),
  'she still sees her own location');

-- Someone in both circles still sees her through the live one.
reset role;
insert into public.circle_members (circle_id, user_id, role) values
  ('10000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000000b', 'member');
select pg_temp.expect(
  pg_temp.sees('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000a'),
  'a member of both circles sees her through the live one');
delete from public.circle_members
where circle_id = '10000000-0000-0000-0000-0000000000c2'
  and user_id = '00000000-0000-0000-0000-00000000000b';

-- Only your own membership, never in the past, never in a circle you are not in.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect_error(
  $$select public.set_circle_pause('10000000-0000-0000-0000-000000000001', 'infinity')$$,
  'cannot pause in a circle you are not in');
select pg_temp.expect_error(
  $$select public.set_circle_pause('10000000-0000-0000-0000-0000000000c2', now() - interval '1 hour')$$,
  'cannot set a pause that already ended');
update public.circle_members set sharing_paused_until = null
where user_id = '00000000-0000-0000-0000-00000000000a';
reset role;
select pg_temp.expect(
  (select sharing_paused_until from public.circle_members
   where circle_id = '10000000-0000-0000-0000-000000000001'
     and user_id = '00000000-0000-0000-0000-00000000000a') = 'infinity',
  'nobody can change membership rows directly');

-- Resuming shows the location again; the pause for everyone still wins.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.set_circle_pause('10000000-0000-0000-0000-000000000001', null);
select pg_temp.expect(
  pg_temp.sees('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000a'),
  'resuming in the circle shows the location again');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
update public.profiles set sharing_paused_until = 'infinity'
where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.expect(
  not pg_temp.sees('00000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-00000000000a'),
  'the pause for everyone hides it from every circle');
rollback;
