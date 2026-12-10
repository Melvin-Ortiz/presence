-- Two unrelated groups never see each other; deleted messages keep no content.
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
-- A second, unrelated group: Eva (e) creates her own circle and Zoe (f) joins it.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000f', 'zoe@example.com', '{"display_name":"Zoe"}');
insert into public.live_locations (user_id, lat, lng, recorded_at) values
  ('00000000-0000-0000-0000-00000000000f', 6.26, -75.57, now());
create temp table g (circle uuid, code text, conv uuid) on commit drop;
grant all on g to authenticated;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
insert into g (circle) select public.create_circle('Otro grupo');
update g set code = public.create_invite(circle);
select pg_temp.act_as('00000000-0000-0000-0000-00000000000f');
select pg_temp.expect(public.join_circle((select code from g)) = (select circle from g),
  'second group: Zoe joins Eva''s circle');
update g set conv = (select id from public.conversations where circle_id = g.circle);
insert into public.messages (conversation_id, sender_id, body)
  select conv, '00000000-0000-0000-0000-00000000000f', 'Secreto del otro grupo' from g;
insert into public.location_history (user_id, lat, lng, recorded_at)
  values ('00000000-0000-0000-0000-00000000000f', 6.26, -75.57, now());

-- First group (Ana) sees nothing of the second one, in any table.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect(not exists (select 1 from public.circles where id = (select circle from g)),
  'isolation: other group''s circle is invisible');
select pg_temp.expect(
  not exists (select 1 from public.circle_members where circle_id = (select circle from g)),
  'isolation: other group''s members are invisible');
select pg_temp.expect(
  not exists (select 1 from public.profiles where id in (
    '00000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-00000000000f')),
  'isolation: other group''s profiles are invisible');
select pg_temp.expect(
  not exists (select 1 from public.live_locations where user_id in (
    '00000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-00000000000f')),
  'isolation: other group''s live locations are invisible');
select pg_temp.expect(
  not exists (select 1 from public.location_history
              where user_id <> '00000000-0000-0000-0000-00000000000a'),
  'isolation: location history is visible only to its owner');
select pg_temp.expect(
  not exists (select 1 from public.conversations where id = (select conv from g)),
  'isolation: other group''s chat is invisible');
select pg_temp.expect(
  not exists (select 1 from public.conversation_members where conversation_id = (select conv from g)),
  'isolation: other group''s chat members are invisible');
select pg_temp.expect(
  not exists (select 1 from public.messages where conversation_id = (select conv from g)),
  'isolation: other group''s messages are invisible');
select pg_temp.expect(
  not exists (select 1 from public.circle_invites where circle_id = (select circle from g)),
  'isolation: other group''s invites are invisible');
select pg_temp.expect(
  (select count(*) from public.notification_settings) = 1,
  'isolation: only your own notification settings');
select pg_temp.expect_error(
  $$select public.get_or_create_direct('00000000-0000-0000-0000-00000000000f')$$,
  'isolation: no direct chat with someone outside your circles');
select pg_temp.expect_error(
  $$insert into public.messages (conversation_id, sender_id, body)
    select conv, '00000000-0000-0000-0000-00000000000a', 'x' from g$$,
  'isolation: cannot write in another group''s chat');

-- Updates and deletes on rows you cannot see change nothing.
update public.circles set name = 'hackeado' where id = (select circle from g);
delete from public.messages where conversation_id = (select conv from g);
update public.live_locations set lat = 0 where user_id = '00000000-0000-0000-0000-00000000000f';

-- And the second group sees nothing of the first one.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000f');
select pg_temp.expect(
  (select count(*) from public.circles) = 1 and (select name from public.circles) = 'Otro grupo',
  'isolation: second group sees only its circle, untouched');
select pg_temp.expect(
  (select count(*) from public.messages) = 1, 'isolation: second group''s message is intact');
select pg_temp.expect(
  (select lat from public.live_locations where user_id = '00000000-0000-0000-0000-00000000000f') = 6.26,
  'isolation: second group''s location is intact');
select pg_temp.expect(
  not exists (select 1 from public.profiles where id in (
    '00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b')),
  'isolation: first group''s profiles are invisible to the second');

-- Deleting a message wipes its content and cannot be undone.
update public.messages set deleted_at = '2000-01-01' where conversation_id = (select conv from g);
reset role;
select pg_temp.expect(
  (select body is null and payload is null and deleted_at > now() - interval '1 minute'
   from public.messages where conversation_id = (select conv from g)),
  'delete: text wiped and server time stamped');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000f');
select pg_temp.expect_error(
  $$update public.messages set deleted_at = null where conversation_id = (select conv from g)$$,
  'delete: a deleted message cannot be restored');
select pg_temp.expect_error(
  $$update public.messages set body = 'otra vez' where conversation_id = (select conv from g)$$,
  'delete: a deleted message cannot be edited');

-- A photo's path and a location's coordinates are wiped too.
insert into public.messages (conversation_id, sender_id, kind, payload)
  select conv, '00000000-0000-0000-0000-00000000000f', 'location', '{"lat": 1, "lng": 2}' from g;
update public.messages set deleted_at = now() where kind = 'location';
reset role;
select pg_temp.expect(
  (select payload is null from public.messages where kind = 'location'),
  'delete: location coordinates wiped');

-- join_attempts has a primary key.
select pg_temp.expect(
  exists (select 1 from pg_constraint
          where conrelid = 'private.join_attempts'::regclass and contype = 'p'),
  'join_attempts has a primary key');
rollback;
