-- Realtime capacity: locations go to each viewer's private topic, to exactly the people the RLS
-- policy lets see them; watch_circle and push_location tell a phone when somebody is looking.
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

-- Does viewer v see owner o through the live_locations_select policy?
create function pg_temp.rls_sees(v uuid, o uuid) returns boolean language plpgsql as $$
declare
  seen boolean;
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claim.sub', v::text, true);
  select exists (select 1 from public.live_locations where user_id = o) into seen;
  perform set_config('role', 'none', true);
  return seen;
end;
$$;

-- The viewers function and the policy agree for every pair of fixture people, also with a
-- pause, a block and a hide in place.
create function pg_temp.agree(label text) returns void language plpgsql as $$
declare
  o uuid;
  v uuid;
  bad int := 0;
begin
  for o in select user_id from public.live_locations loop
    for v in select id from public.profiles where id <> o loop
      if pg_temp.rls_sees(v, o) is distinct from
         (v in (select private.location_viewers(o))) then
        bad := bad + 1;
        raise notice 'mismatch: viewer % owner %', v, o;
      end if;
    end loop;
  end loop;
  perform pg_temp.expect(bad = 0, 'location_viewers matches the policy: ' || label);
end;
$$;

begin;
select pg_temp.agree('fixtures');

-- Beto blocks Ana; Ana hides from Beto; a circle pause: the rule still matches.
insert into public.blocks (blocker_id, blocked_id)
values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000a');
select pg_temp.agree('with a block');
delete from public.blocks;
insert into public.location_hides (owner_id, viewer_id, until)
values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b', 'infinity');
select pg_temp.agree('with a hide');
delete from public.location_hides;
update public.circle_members set sharing_paused_until = now() + interval '1 hour'
where user_id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.agree('with a circle pause');
update public.circle_members set sharing_paused_until = null;
update public.profiles set sharing_paused_until = now() + interval '1 hour'
where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.agree('with a global pause');
update public.profiles set sharing_paused_until = null
where id = '00000000-0000-0000-0000-00000000000a';

-- A new position reaches Beto's topic only, once.
delete from realtime.messages;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.push_location(18.5, -69.9, 10, 0, null, 0.8, false, null, now() + interval '5 minutes');
reset role;
select pg_temp.expect(
  (select count(*) from realtime.messages where event = 'location'
   and topic = 'loc:00000000-0000-0000-0000-00000000000b') = 1,
  'a new position is sent to a circle mate');
select pg_temp.expect(
  not exists (select 1 from realtime.messages
              where topic = 'loc:00000000-0000-0000-0000-00000000000e'),
  'nothing is sent to someone outside the circle');
select pg_temp.expect(
  (select payload ->> 'lat' from realtime.messages where event = 'location' limit 1)::float = 18.5,
  'the message carries the position');

-- An older upload is turned down by the guard and sends nothing.
delete from realtime.messages;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.push_location(1, 1, 10, 0, null, 0.8, false, null, now() - interval '1 hour');
reset role;
select pg_temp.expect(not exists (select 1 from realtime.messages),
  'a refused older upload broadcasts nothing');

-- Only the owner of a topic can read it.
insert into realtime.messages (topic, event, payload) values
  ('loc:00000000-0000-0000-0000-00000000000b', 'location', '{}');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select set_config('realtime.topic', 'loc:00000000-0000-0000-0000-00000000000b', true);
select pg_temp.expect((select count(*) from realtime.messages) = 0,
  'someone else cannot join a viewer''s topic');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select count(*) from realtime.messages) > 0,
  'the viewer can join their own topic');
reset role;
select set_config('realtime.topic', '', true);

-- Pause sends a refresh to circle mates.
delete from realtime.messages;
update public.profiles set sharing_paused_until = now() + interval '1 hour'
where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.expect(
  exists (select 1 from realtime.messages where event = 'refresh'
          and topic = 'loc:00000000-0000-0000-0000-00000000000b'),
  'a pause tells circle mates to refresh');
update public.profiles set sharing_paused_until = null
where id = '00000000-0000-0000-0000-00000000000a';

-- Watching: Beto opens the circle's map; Ana's next upload learns she is watched.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect(
  public.push_location(18.5, -69.9, 10, 0, null, 0.8, false, null, now() + interval '6 minutes')
    is null,
  'nobody watching: push_location returns null');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.watch_circle((select circle_id from public.circle_members
                            where user_id = '00000000-0000-0000-0000-00000000000b' limit 1));
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect(
  public.push_location(18.5, -69.9, 10, 0, null, 0.8, false, null, now() + interval '7 minutes')
    > now(),
  'watched: push_location returns until when');
select pg_temp.expect(
  not exists (select 1 from public.location_watch
              where user_id = '00000000-0000-0000-0000-00000000000b'),
  'watching does not mark the watcher');
reset role;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect_error(
  $$select public.watch_circle((select circle_id from public.circle_members
     where user_id = '00000000-0000-0000-0000-00000000000a' limit 1))$$,
  'only a member can watch a circle');
select pg_temp.expect_error(
  $$insert into public.location_watch values ('00000000-0000-0000-0000-00000000000a', now())$$,
  'nobody writes location_watch directly');
reset role;
rollback;
