-- Social phase 2: private messages and message requests.
-- Fixtures: Ana (a) and Beto (b) share "Nosotros"; Eva (e) is an outsider. Fran (…11) and
-- Gus (…12) have no circle.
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
create function pg_temp.expect_error(stmt text, pattern text, msg text) returns void
language plpgsql as $$
begin
  execute stmt;
  raise exception 'FAIL: % (no error raised)', msg;
exception when others then
  if sqlerrm like 'FAIL:%' then raise; end if;
  if sqlerrm not like pattern then raise exception 'FAIL: % (got %)', msg, sqlerrm; end if;
  raise notice 'ok - % (%)', msg, sqlerrm;
end;
$$;

begin;
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000011', 'fran@example.com', '{"display_name":"Fran"}'),
  ('00000000-0000-0000-0000-000000000012', 'gus@example.com', '{"display_name":"Gus"}');
create temp table t (k text primary key, v uuid);
grant all on t to authenticated;

-- Defaults: only friends and circle mates ------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect_error(
  $q$select public.get_or_create_direct('00000000-0000-0000-0000-000000000011')$q$,
  '%messages_closed%', 'by default strangers cannot write to you');
select pg_temp.expect_error(
  $q$select public.get_or_create_direct('00000000-0000-0000-0000-000000000099')$q$,
  '%not_found%', 'unknown people read as not found');

-- Friends can write without sharing a circle ---------------------------------------------------
select public.send_friend_request('00000000-0000-0000-0000-000000000011');
select pg_temp.act_as('00000000-0000-0000-0000-000000000011');
select public.respond_friend_request(
  (select id from public.friendships where addressee_id = '00000000-0000-0000-0000-000000000011'),
  true);
insert into t values ('friends', public.get_or_create_direct('00000000-0000-0000-0000-00000000000e'));
insert into public.messages (conversation_id, sender_id, body)
  select v, '00000000-0000-0000-0000-000000000011', 'hola Eva' from t where k = 'friends';
select pg_temp.expect(
  (select request_state from public.conversations where id = (select v from t where k = 'friends'))
    is null,
  'a chat between friends is not a request');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect(
  public.get_or_create_direct('00000000-0000-0000-0000-000000000011') = (select v from t where k = 'friends'),
  'both friends get the same chat');
insert into public.messages (conversation_id, sender_id, kind, payload)
  select v, '00000000-0000-0000-0000-00000000000e', 'location', '{"lat": 1, "lng": 2}'
  from t where k = 'friends';
select pg_temp.expect(
  (select count(*) from public.messages where conversation_id = (select v from t where k = 'friends')) = 2,
  'friends can send any kind of message');
select pg_temp.expect(
  (select can_post and reason is null from public.direct_chat_status((select v from t where k = 'friends'))),
  'the chat status says I can write');

-- Removing the friendship closes the chat when they share no circle ---------------------------
select public.remove_friend('00000000-0000-0000-0000-000000000011');
select pg_temp.expect(
  not exists (select 1 from public.conversations where id = (select v from t where k = 'friends')),
  'after removing the friend the chat is gone from both lists');
reset role;
select pg_temp.expect(
  (select count(*) from public.messages where conversation_id = (select v from t where k = 'friends')) = 2,
  'the history is kept (back if they become friends again)');

-- Policy "nobody" ------------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
insert into t values ('circle', public.get_or_create_direct('00000000-0000-0000-0000-00000000000b'));
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
update public.privacy_settings set message_policy = 'nobody'
  where user_id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect_error(
  $q$select public.get_or_create_direct('00000000-0000-0000-0000-00000000000b')$q$,
  '%messages_closed%', 'with "nobody" no new direct chat can be opened');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect(
  public.get_or_create_direct('00000000-0000-0000-0000-00000000000b') = (select v from t where k = 'circle'),
  'an existing chat still opens (to read it)');
select pg_temp.expect_error(
  $q$insert into public.messages (conversation_id, sender_id, body)
     select v, '00000000-0000-0000-0000-00000000000a', 'hola' from t where k = 'circle'$q$,
  '%row-level security%', 'with "nobody" not even circle mates can send a direct message');
select pg_temp.expect(
  (select not can_post and reason = 'closed'
   from public.direct_chat_status((select v from t where k = 'circle'))),
  'the composer explains the chat is closed');
insert into public.messages (conversation_id, sender_id, body)
  select c.id, '00000000-0000-0000-0000-00000000000a', 'en el círculo'
  from public.conversations c where c.kind = 'circle' and c.circle_id = '10000000-0000-0000-0000-000000000001';
select pg_temp.expect(true, 'circle chats are not affected by the message policy');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
update public.privacy_settings set message_policy = 'friends'
  where user_id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
insert into public.messages (conversation_id, sender_id, body)
  select v, '00000000-0000-0000-0000-00000000000a', 'hola' from t where k = 'circle';
select pg_temp.expect(true, 'circle mates write again once the policy allows it');

-- Message requests ------------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-000000000012');
update public.privacy_settings set message_policy = 'everyone'
  where user_id = '00000000-0000-0000-0000-000000000012';
select pg_temp.act_as('00000000-0000-0000-0000-000000000011');
insert into t values ('req', public.get_or_create_direct('00000000-0000-0000-0000-000000000012'));
select pg_temp.expect(
  (select request_state = 'pending' and request_by = '00000000-0000-0000-0000-000000000011'
   from public.conversations where id = (select v from t where k = 'req')),
  'writing to a stranger with "everyone" opens a request');
select pg_temp.expect(
  (select display_name from public.profiles where id = '00000000-0000-0000-0000-000000000012') = 'Gus',
  'the sender sees the recipient''s name in the chat');
select pg_temp.expect_error(
  $q$insert into public.messages (conversation_id, sender_id, kind, payload)
     select v, '00000000-0000-0000-0000-000000000011', 'location', '{"lat": 1, "lng": 2}'
     from t where k = 'req'$q$,
  '%row-level security%', 'a pending request carries only text (no location, photo or voice)');
insert into public.messages (conversation_id, sender_id, body)
  select v, '00000000-0000-0000-0000-000000000011', 'm' || g from t, generate_series(1, 3) g
  where k = 'req';
select pg_temp.expect_error(
  $q$insert into public.messages (conversation_id, sender_id, body)
     select v, '00000000-0000-0000-0000-000000000011', 'm4' from t where k = 'req'$q$,
  '%row-level security%', 'at most 3 messages until the request is accepted');
select pg_temp.expect(
  (select not can_post and reason = 'request_limit' and request_mine and sent_in_request = 3
   from public.direct_chat_status((select v from t where k = 'req'))),
  'the sender is told to wait for an answer');
select pg_temp.expect(
  public.get_or_create_direct('00000000-0000-0000-0000-000000000012') = (select v from t where k = 'req'),
  'opening the chat again does not create a second request');

select pg_temp.act_as('00000000-0000-0000-0000-000000000012');
select pg_temp.expect(
  (select request_state = 'pending' and request_by = '00000000-0000-0000-0000-000000000011'
   from public.list_conversations() where id = (select v from t where k = 'req')),
  'the recipient sees the request in the chat list');
select pg_temp.expect(
  (select display_name from public.profiles where id = '00000000-0000-0000-0000-000000000011') = 'Fran',
  'the recipient sees who is writing');
select pg_temp.expect(
  (select can_post and reason is null and not request_mine
   from public.direct_chat_status((select v from t where k = 'req'))),
  'the recipient may answer (answering accepts)');
insert into public.messages (conversation_id, sender_id, body)
  select v, '00000000-0000-0000-0000-000000000012', 'hola Fran' from t where k = 'req';
select pg_temp.expect(
  (select request_state from public.conversations where id = (select v from t where k = 'req')) = 'accepted',
  'replying accepts the request');
select pg_temp.act_as('00000000-0000-0000-0000-000000000011');
insert into public.messages (conversation_id, sender_id, kind, payload)
  select v, '00000000-0000-0000-0000-000000000011', 'location', '{"lat": 1, "lng": 2}'
  from t where k = 'req';
select pg_temp.expect(true, 'after accepting there is no limit and any kind is allowed');

-- Declining -------------------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
insert into t values ('spam', public.get_or_create_direct('00000000-0000-0000-0000-000000000012'));
insert into public.messages (conversation_id, sender_id, body)
  select v, '00000000-0000-0000-0000-00000000000e', 'compra ya' from t where k = 'spam';
select pg_temp.act_as('00000000-0000-0000-0000-000000000011');
select pg_temp.expect_error(
  $q$select public.respond_message_request((select v from t where k = 'spam'), false)$q$,
  '%request_not_found%', 'nobody else can answer someone''s request');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect_error(
  $q$select public.respond_message_request((select v from t where k = 'spam'), true)$q$,
  '%request_not_found%', 'the sender cannot accept their own request');
select pg_temp.act_as('00000000-0000-0000-0000-000000000012');
select public.respond_message_request((select v from t where k = 'spam'), false);
select pg_temp.expect(
  not exists (select 1 from public.list_conversations() where id = (select v from t where k = 'spam')),
  'a declined request leaves the recipient''s list');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect_error(
  $q$insert into public.messages (conversation_id, sender_id, body)
     select v, '00000000-0000-0000-0000-00000000000e', 'otra vez' from t where k = 'spam'$q$,
  '%row-level security%', 'the sender cannot keep writing after a decline');
select pg_temp.expect(
  public.get_or_create_direct('00000000-0000-0000-0000-000000000012') = (select v from t where k = 'spam')
  and (select request_state from public.conversations where id = (select v from t where k = 'spam')) = 'declined',
  'nor open a new request');
select pg_temp.expect(
  (select not can_post and reason = 'declined'
   from public.direct_chat_status((select v from t where k = 'spam'))),
  'the sender sees the chat as closed');

-- Blocks cut every direct message -------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.block_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect(
  (select not can_post and reason = 'blocked'
   from public.direct_chat_status((select v from t where k = 'circle'))),
  'the person who blocked sees "blocked"');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect_error(
  $q$insert into public.messages (conversation_id, sender_id, body)
     select v, '00000000-0000-0000-0000-00000000000a', 'hola?' from t where k = 'circle'$q$,
  '%row-level security%', 'a blocked person cannot write, even sharing a circle');
select pg_temp.expect(
  (select not can_post and reason = 'closed'
   from public.direct_chat_status((select v from t where k = 'circle'))),
  'and is not told about the block');
select pg_temp.expect_error(
  $q$select public.get_or_create_direct('00000000-0000-0000-0000-00000000000b')$q$,
  '%not_found%', 'opening the chat reads as not found');
select pg_temp.expect_error(
  $q$select public.create_group('Grupo', array['00000000-0000-0000-0000-00000000000b']::uuid[])$q$,
  '%not_circle_mate%', 'nor can they be put in a new group together');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.unblock_user('00000000-0000-0000-0000-00000000000a');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
insert into public.messages (conversation_id, sender_id, body)
  select v, '00000000-0000-0000-0000-00000000000a', 'de nuevo' from t where k = 'circle';
select pg_temp.expect(true, 'unblocking opens the chat again');

-- Groups with friends ---------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-000000000011');
select public.send_friend_request('00000000-0000-0000-0000-000000000012');
select pg_temp.act_as('00000000-0000-0000-0000-000000000012');
select public.respond_friend_request(
  (select id from public.friendships where requester_id = '00000000-0000-0000-0000-000000000011'
     and addressee_id = '00000000-0000-0000-0000-000000000012'),
  true);
select pg_temp.expect(
  public.create_group('Amigos', array['00000000-0000-0000-0000-000000000011']::uuid[]) is not null,
  'a group can be made with friends who share no circle');
select pg_temp.expect_error(
  $q$select public.create_group('Extraños', array['00000000-0000-0000-0000-00000000000e']::uuid[])$q$,
  '%not_circle_mate%', 'but not with strangers');

-- Leaving the last circle keeps the chat of friends ---------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.send_friend_request('00000000-0000-0000-0000-00000000000b');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.respond_friend_request(
  (select id from public.friendships where requester_id = '00000000-0000-0000-0000-00000000000a'),
  true);
select public.leave_circle('10000000-0000-0000-0000-000000000001');
select pg_temp.expect(
  exists (select 1 from public.list_conversations() where id = (select v from t where k = 'circle')),
  'friends keep their chat after leaving the shared circle');

-- Daily limit on requests -----------------------------------------------------------------------
reset role;
insert into private.message_request_log (user_id)
  select '00000000-0000-0000-0000-00000000000e' from generate_series(1, 19);
update public.privacy_settings set message_policy = 'everyone'
  where user_id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect_error(
  $q$select public.get_or_create_direct('00000000-0000-0000-0000-00000000000a')$q$,
  '%daily_limit%', 'at most 20 new message requests a day');
select pg_temp.expect(
  has_table_privilege('authenticated', 'private.message_request_log', 'select') is false,
  'clients cannot read the request log');
rollback;
