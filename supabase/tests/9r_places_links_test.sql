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
begin;
-- Places: Ana adds one in her circle; Beto cannot read it; Eva cannot add one there.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
insert into public.places (owner_id, circle_id, name, lat, lng, radius_m) values
  ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000001', 'Casa',
   4.6, -74.08, 150);
select pg_temp.expect((select count(*) from public.places) = 1, 'the owner reads her places');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select count(*) from public.places) = 0, 'nobody else reads them');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect_error(
  $$insert into public.places (owner_id, circle_id, name, lat, lng) values
    ('00000000-0000-0000-0000-00000000000e', '10000000-0000-0000-0000-000000000001', 'X', 1, 1)$$,
  'cannot add a place in a circle you are not in');
select pg_temp.expect_error(
  $$insert into public.places (owner_id, circle_id, name, lat, lng) values
    ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000001', 'X', 1, 1)$$,
  'cannot add a place for someone else');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect_error(
  $$insert into public.places (owner_id, circle_id, name, lat, lng, radius_m) values
    ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000001', 'X', 1, 1, 5000)$$,
  'the radius stays between 50 m and 1 km');

-- Live links: the website (anon) sees the first name and location until the link expires.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table link on commit drop as select * from public.create_location_link(60);
grant select on link to anon, authenticated;
select pg_temp.expect((select length(token) from link) = 64, 'a link has a 64-character token');
reset role;
set local role anon;
select pg_temp.expect(
  (select lat from public.shared_location((select token from link))) = 4.60
  and (select display_name from public.shared_location((select token from link))) = 'Ana',
  'anyone with the link sees the live location and the first name');
select pg_temp.expect(
  not exists (select 1 from public.shared_location(repeat('0', 64))),
  'a wrong token shows nothing');
select pg_temp.expect(
  not exists (select 1 from public.location_links), 'the website cannot list links');
select pg_temp.expect_error(
  $$select * from public.create_location_link(60)$$, 'the website cannot create links');
reset role;
update public.profiles set sharing_paused_until = 'infinity'
where id = '00000000-0000-0000-0000-00000000000a';
set local role anon;
select pg_temp.expect(
  (select paused and lat is null from public.shared_location((select token from link))),
  'paused for everyone: the link shows no location');
reset role;
update public.location_links set expires_at = now() - interval '1 second';
set local role anon;
select pg_temp.expect(
  not exists (select 1 from public.shared_location((select token from link))),
  'an expired link shows nothing');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect_error($$select * from public.create_location_link(5)$$,
  'a link lasts at least 15 minutes');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(
  not exists (select 1 from public.location_links), 'nobody else reads my links');

-- Alerts outbox: the phone picks the message id, so a retry after a lost answer adds nothing.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
insert into public.messages (id, conversation_id, sender_id, kind, body, payload) values
  ('30000000-0000-0000-0000-0000000000a1', '20000000-0000-0000-0000-000000000001',
   '00000000-0000-0000-0000-00000000000a', 'text', 'SOS', '{"event":"sos"}')
  on conflict do nothing;
insert into public.messages (id, conversation_id, sender_id, kind, body, payload) values
  ('30000000-0000-0000-0000-0000000000a1', '20000000-0000-0000-0000-000000000001',
   '00000000-0000-0000-0000-00000000000a', 'text', 'SOS', '{"event":"sos"}')
  on conflict do nothing;
select pg_temp.expect(
  (select count(*) from public.messages where id = '30000000-0000-0000-0000-0000000000a1') = 1,
  'an alert sent twice with the same id is saved once');
rollback;
