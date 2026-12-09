-- Post-redesign hardening: set-based policies keep the same visibility, new limits hold.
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
-- Beto (b) shares "Nosotros" with Ana (a); Eva (e) is outside.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(
  (select count(*) from public.profiles) = 2, 'profiles: self and circle-mates only');
select pg_temp.expect(
  (select count(*) from public.circles) = 1, 'circles: only the ones you belong to');
select pg_temp.expect(
  (select count(*) from public.circle_members) = 2, 'members: only of your circles');
select pg_temp.expect(
  (select count(*) from public.live_locations) = 2, 'live locations: self and circle-mates');
select pg_temp.expect(
  (select count(*) from public.messages) >= 1, 'messages: your conversations');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect(
  (select count(*) from public.profiles) = 1, 'outsider sees only their own profile');
select pg_temp.expect(
  (select count(*) from public.live_locations) = 1, 'outsider sees only their own location');
select pg_temp.expect(
  (select count(*) from public.messages) = 0, 'outsider sees no messages');
select pg_temp.expect_error(
  $$insert into public.messages (conversation_id, sender_id, body)
    values ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000e', 'x')$$,
  'outsider cannot write in a conversation');

-- A paused person disappears from the map of their circle-mates.
reset role;
update public.profiles set sharing_paused_until = 'infinity'
  where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(
  not exists (select 1 from public.live_locations
              where user_id = '00000000-0000-0000-0000-00000000000a'),
  'paused circle-mate is hidden from the map');

-- Location messages need numeric coordinates in range.
select pg_temp.expect_error(
  $$insert into public.messages (conversation_id, sender_id, kind, payload)
    values ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b',
            'location', '{"lat": "x", "lng": 1}')$$,
  'a location with text coordinates is rejected');
select pg_temp.expect_error(
  $$insert into public.messages (conversation_id, sender_id, kind, payload)
    values ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b',
            'location', '{"lat": 95, "lng": 1}')$$,
  'a location out of range is rejected');
insert into public.messages (conversation_id, sender_id, kind, payload)
  values ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b',
          'location', '{"lat": 4.6, "lng": -74.08}');
select pg_temp.expect(true, 'a valid location message is accepted');

-- Groups are capped at 50 people.
select pg_temp.expect_error(
  $$select public.create_group('Enorme',
      array(select gen_random_uuid() from generate_series(1, 51)))$$,
  'a group of more than 50 people is rejected');
select pg_temp.expect(
  public.create_group('Dúo', array['00000000-0000-0000-0000-00000000000a'::uuid]) is not null,
  'a small group with a circle-mate still works');
rollback;
