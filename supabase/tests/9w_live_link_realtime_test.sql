-- Live link page in real time: each new position of someone with an active link goes to that
-- link's topic, which only the website holding the link can join, and nothing goes out while
-- the person pauses or after the link ends.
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
-- Whether the website (anon) may join a topic: Realtime checks that the policy lets it read
-- realtime.messages with that topic set.
create function pg_temp.anon_joins(t text) returns boolean language plpgsql as $$
declare
  n bigint;
begin
  perform set_config('realtime.topic', t, true);
  perform set_config('role', 'anon', true);
  select count(*) from realtime.messages into n;
  perform set_config('role', 'none', true);
  perform set_config('realtime.topic', '', true);
  return n > 0;
end;
$$;

begin;
grant select on realtime.messages to anon;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table link on commit drop as select * from public.create_location_link(60);
grant select on link to anon, authenticated;
reset role;
create temp table t on commit drop as
  select 'link:' || encode(sha256(token::bytea), 'hex') as topic from link;
grant select on t to anon, authenticated;
select pg_temp.expect(
  (select l.topic from public.location_links l join link using (token)) = (select topic from t),
  'the topic is link: plus the SHA-256 of the token');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.push_location(18.5, -69.9, 12, 20, 90, 0.8, false, null, now() + interval '5 minutes');
reset role;
select pg_temp.expect(
  (select count(*) from realtime.messages where event = 'location'
   and topic = (select topic from t) and (payload ->> 'speed_mps')::real = 20) = 1,
  'a new position goes to the link topic, with speed');
select pg_temp.expect(
  not exists (select 1 from realtime.messages where topic = (select topic from t)
    and payload ? 'battery_level'),
  'the link gets no battery level');
select pg_temp.expect(pg_temp.anon_joins((select topic from t)),
  'the website joins the topic of an active link');
select pg_temp.expect(not pg_temp.anon_joins('link:' || repeat('0', 64)),
  'a made-up topic shows nothing');
select pg_temp.expect(
  not pg_temp.anon_joins('loc:00000000-0000-0000-0000-00000000000b'),
  'the website cannot join a viewer topic');

set local role anon;
select pg_temp.expect(
  (select initials = 'A' and speed_mps = 20 and heading = 90
   from public.shared_location((select token from link))),
  'the page gets the initials and how the person moves');
reset role;

-- Paused: nothing is sent.
update public.profiles set sharing_paused_until = 'infinity'
where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.push_location(18.6, -69.9, 12, 0, null, 0.8, false, null, now() + interval '6 minutes');
reset role;
select pg_temp.expect(
  (select count(*) from realtime.messages where topic = (select topic from t)) = 1,
  'nothing goes to the link while paused');
update public.profiles set sharing_paused_until = null
where id = '00000000-0000-0000-0000-00000000000a';

-- Ended: nothing is sent and the topic can no longer be joined.
update public.location_links set expires_at = now() - interval '1 second';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.push_location(18.7, -69.9, 12, 0, null, 0.8, false, null, now() + interval '7 minutes');
reset role;
select pg_temp.expect(
  (select count(*) from realtime.messages where topic = (select topic from t)) = 1,
  'nothing goes to an ended link');
select pg_temp.expect(not pg_temp.anon_joins((select topic from t)),
  'an ended link topic cannot be joined');
rollback;
