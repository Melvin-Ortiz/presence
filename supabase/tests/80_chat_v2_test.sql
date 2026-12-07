-- v2, bloque 7: reactions, replies and chat photos.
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

-- Ana (a) and Beto (b) share circle 1 and its chat; Eva (e) is outside.
begin;
create temp table t (conv uuid, other uuid, msg uuid, foreign_msg uuid) on commit drop;
grant all on t to authenticated;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
insert into t (conv) select id from public.conversations where kind = 'circle' limit 1;
update t set msg = (
  select id from public.messages where conversation_id = (select conv from t) limit 1);
-- A second conversation (Ana with Beto, direct) to test cross-conversation replies.
update t set other = public.get_or_create_direct('00000000-0000-0000-0000-00000000000b');
insert into public.messages (conversation_id, sender_id, body)
  select other, '00000000-0000-0000-0000-00000000000a', 'en el directo' from t;
update t set foreign_msg = (select id from public.messages where body = 'en el directo');

-- Replies
insert into public.messages (conversation_id, sender_id, body, reply_to)
  select conv, '00000000-0000-0000-0000-00000000000a', 'respondo', msg from t;
select pg_temp.expect(
  exists (select 1 from public.messages where body = 'respondo' and reply_to = (select msg from t)),
  'a member can reply to a message of the same chat');
select pg_temp.expect_error(
  format($$insert into public.messages (conversation_id, sender_id, body, reply_to)
           values (%L, '00000000-0000-0000-0000-00000000000a', 'x', %L)$$,
         (select conv from t), (select foreign_msg from t)),
  'cannot reply to a message of another chat');

-- Photos
insert into public.messages (conversation_id, sender_id, kind, payload)
  select conv, '00000000-0000-0000-0000-00000000000a', 'image',
         jsonb_build_object('path', conv::text || '/00000000-0000-0000-0000-00000000000a-1.jpg', 'width', 800, 'height', 600) from t;
select pg_temp.expect(
  exists (select 1 from public.messages where kind = 'image'),
  'a member can send a photo message');
select pg_temp.expect_error(
  format($$insert into public.messages (conversation_id, sender_id, kind, payload)
           values (%L, '00000000-0000-0000-0000-00000000000a', 'image', '{}')$$,
         (select conv from t)),
  'a photo message needs a path');

insert into storage.objects (bucket_id, name)
  select 'chat-media', conv::text || '/00000000-0000-0000-0000-00000000000a-1.jpg' from t;
select pg_temp.expect(
  (select count(*) from storage.objects where bucket_id = 'chat-media') = 1,
  'a member can upload into the chat folder');
select pg_temp.expect_error(
  $$insert into storage.objects (bucket_id, name) values ('chat-media', 'no-es-uuid/foto.jpg')$$,
  'uploads outside a conversation folder are refused');
select pg_temp.expect_error(
  format($$insert into storage.objects (bucket_id, name) values ('chat-media', %L)$$,
         (select conv from t)::text || '/00000000-0000-0000-0000-00000000000b-1.jpg'),
  'a photo file must be named after its uploader');

-- Reactions
insert into public.message_reactions (message_id, user_id, emoji)
  select msg, '00000000-0000-0000-0000-00000000000a', '❤️' from t;
select pg_temp.expect_error(
  format($$insert into public.message_reactions (message_id, user_id, emoji)
           values (%L, '00000000-0000-0000-0000-00000000000b', '👍')$$, (select msg from t)),
  'cannot react on behalf of someone else');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(
  (select count(*) from public.message_reactions where message_id = (select msg from t)) = 1,
  'Beto sees Ana''s reaction');
delete from public.message_reactions where user_id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.expect(
  (select count(*) from public.message_reactions where message_id = (select msg from t)) = 1,
  'Beto cannot remove Ana''s reaction');
select pg_temp.expect(
  (select count(*) from storage.objects where bucket_id = 'chat-media') = 1,
  'Beto (member) can see the chat photo');
delete from storage.objects where bucket_id = 'chat-media';
select pg_temp.expect(
  (select count(*) from storage.objects where bucket_id = 'chat-media') = 1,
  'Beto cannot delete Ana''s photo');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect(
  (select count(*) from public.message_reactions) = 0,
  'Eva (outside) sees no reactions');
select pg_temp.expect(
  (select count(*) from storage.objects where bucket_id = 'chat-media') = 0,
  'Eva (outside) cannot see chat photos');
select pg_temp.expect_error(
  format($$insert into public.message_reactions (message_id, user_id, emoji)
           values (%L, '00000000-0000-0000-0000-00000000000e', '👍')$$, (select msg from t)),
  'Eva cannot react to a chat she is not in');
select pg_temp.expect_error(
  format($$insert into storage.objects (bucket_id, name) values ('chat-media', %L)$$,
         (select conv from t)::text || '/00000000-0000-0000-0000-00000000000e-1.jpg'),
  'Eva cannot upload into a chat she is not in');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
delete from storage.objects where bucket_id = 'chat-media';
select pg_temp.expect(
  (select count(*) from storage.objects where bucket_id = 'chat-media') = 0,
  'Ana can delete her own photo');
rollback;
