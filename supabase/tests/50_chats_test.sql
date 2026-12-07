-- Phase 4: direct and group chats, unread counts, ntfy topic secrecy.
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

-- Ana (a) and Beto (b) share circle 1; Eva (e) is outside.
begin;
create temp table t (direct uuid, grp uuid) on commit drop;
grant all on t to authenticated;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
insert into t (direct) select public.get_or_create_direct('00000000-0000-0000-0000-00000000000b');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(
  public.get_or_create_direct('00000000-0000-0000-0000-00000000000a') = (select direct from t),
  'both people get the same 1:1 chat');
select pg_temp.expect_error(
  $$select public.get_or_create_direct('00000000-0000-0000-0000-00000000000e')$$,
  'cannot open a 1:1 chat with someone outside your circles');
select pg_temp.expect_error(
  $$select public.get_or_create_direct('00000000-0000-0000-0000-00000000000b')$$,
  'cannot open a 1:1 chat with yourself');

-- Messages, unread counts and last_message_at.
insert into public.messages (conversation_id, sender_id, body)
  select direct, '00000000-0000-0000-0000-00000000000b', 'hola' from t;
insert into public.messages (conversation_id, sender_id, kind, payload)
  select direct, '00000000-0000-0000-0000-00000000000b', 'location',
         '{"lat": 4.6, "lng": -74.08, "accuracy_m": 10}' from t;
select pg_temp.expect_error(
  format($$insert into public.messages (conversation_id, sender_id, body) values (%L, %L, '  ')$$,
         (select direct from t), '00000000-0000-0000-0000-00000000000b'),
  'empty text messages are rejected');
select pg_temp.expect(
  (select unread_count from public.list_conversations() where id = (select direct from t)) = 0,
  'own messages are never unread');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect(
  (select unread_count from public.list_conversations() where id = (select direct from t)) = 2,
  'recipient sees 2 unread messages');
select pg_temp.expect(
  (select last_kind from public.list_conversations() where id = (select direct from t)) = 'location',
  'list shows the last message');
select pg_temp.expect(
  (select last_message_at is not null from public.conversations where id = (select direct from t)),
  'last_message_at is updated by the server');
update public.conversation_members set last_read_at = now() + interval '1 second'
  where conversation_id = (select direct from t)
    and user_id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.expect(
  (select unread_count from public.list_conversations() where id = (select direct from t)) = 0,
  'marking as read clears unread');
select pg_temp.expect_error(
  format($$update public.messages set notified_at = now() where conversation_id = %L$$,
         (select direct from t)),
  'clients cannot set notified_at');

-- Groups.
select pg_temp.expect_error(
  $$select public.create_group('Fiesta', array['00000000-0000-0000-0000-00000000000e']::uuid[])$$,
  'cannot add someone outside your circles to a group');
update t set grp = public.create_group('Fiesta', array['00000000-0000-0000-0000-00000000000b']::uuid[]);
select pg_temp.expect(
  (select count(*) from public.conversation_members
   where conversation_id = (select grp from t)) = 2,
  'group includes the creator and the chosen members');

-- Outsider sees nothing.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect(
  not exists (select 1 from public.list_conversations()
              where id in ((select direct from t), (select grp from t))),
  'outsider does not see the chats in their list');
select pg_temp.expect(
  not exists (select 1 from public.messages where conversation_id = (select direct from t)),
  'outsider cannot read 1:1 messages');
select pg_temp.expect(
  not exists (select 1 from public.notification_settings
              where user_id <> '00000000-0000-0000-0000-00000000000e'),
  'nobody can read another person''s ntfy topic');

-- Topic rotation.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table old_topic on commit drop as
  select ntfy_topic from public.notification_settings
  where user_id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.expect(
  public.rotate_ntfy_topic() <> (select ntfy_topic from old_topic),
  'rotate_ntfy_topic issues a new secret topic');

-- Leaving the last shared circle closes the 1:1 chat for both.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.leave_circle('10000000-0000-0000-0000-000000000001');
reset role;
select pg_temp.expect(
  not exists (select 1 from public.conversation_members where conversation_id = (select direct from t)),
  'leaving the last shared circle removes both from the 1:1 chat');
rollback;
