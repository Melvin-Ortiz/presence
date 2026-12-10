-- Social phase 1: friendships, blocks, privacy settings, presence, circle invitations.
-- Fixtures: Ana (a) and Beto (b) share "Nosotros"; Eva (e) is an outsider. Here we add
-- Fran (…11) and Gus (…12) with no circle.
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

-- Privacy settings ----------------------------------------------------------------------------
select pg_temp.expect(
  (select count(*) from public.privacy_settings) = (select count(*) from public.profiles),
  'every profile has privacy settings (backfill and trigger)');
select pg_temp.expect(
  (select discoverable = false and message_policy = 'friends' and request_policy = 'everyone'
     and profile_visibility = 'friends'
   from public.privacy_settings where user_id = '00000000-0000-0000-0000-000000000011'),
  'defaults: not in search, messages from friends, requests from everyone');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect((select count(*) from public.privacy_settings) = 1,
  'I only read my own privacy settings');
update public.privacy_settings set discoverable = true
  where user_id = '00000000-0000-0000-0000-00000000000a';
reset role;
select pg_temp.expect(
  (select discoverable from public.privacy_settings
   where user_id = '00000000-0000-0000-0000-00000000000a') = false,
  'nobody can change someone else''s settings');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect_error(
  $q$update public.privacy_settings set user_id = '00000000-0000-0000-0000-00000000000a'$q$,
  '%permission denied%', 'the owner column cannot be changed');

-- Requests ------------------------------------------------------------------------------------
select pg_temp.expect_error(
  $q$select public.send_friend_request('00000000-0000-0000-0000-00000000000e')$q$,
  '%self_request%', 'no requests to yourself');
select pg_temp.expect_error(
  $q$select public.send_friend_request('00000000-0000-0000-0000-000000000099')$q$,
  '%not_found%', 'no requests to someone who does not exist');
select pg_temp.expect_error(
  $q$insert into public.friendships (requester_id, addressee_id) values
     ('00000000-0000-0000-0000-00000000000e', '00000000-0000-0000-0000-000000000011')$q$,
  '%permission denied%', 'clients cannot insert friendships directly');

select pg_temp.expect(
  (public.send_friend_request('00000000-0000-0000-0000-000000000011') ->> 'status') = 'pending',
  'Eva sends Fran a request');
select pg_temp.expect(
  (public.send_friend_request('00000000-0000-0000-0000-000000000011') ->> 'status') = 'pending',
  'sending again is idempotent (no duplicate)');
reset role;
select pg_temp.expect((select count(*) from public.friendships) = 1, 'still one row');
select pg_temp.expect(
  (select count(*) from private.friend_request_log
   where user_id = '00000000-0000-0000-0000-00000000000e') = 1,
  'an idempotent resend does not count against the daily limit');

-- Who can see it
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect((select count(*) from public.friendships) = 0,
  'a third person sees no one else''s requests');
select pg_temp.act_as('00000000-0000-0000-0000-000000000011');
select pg_temp.expect(
  (select count(*) from public.list_friend_requests() where direction = 'incoming') = 1,
  'Fran sees the incoming request');
select pg_temp.expect(
  (select display_name from public.list_friend_requests()) = 'eva',
  'with the sender''s name, although they are not friends yet');
select pg_temp.expect(
  (select state from public.relationship_with('00000000-0000-0000-0000-00000000000e'))
    = 'incoming', 'relationship reads incoming for the addressee');
select pg_temp.expect(
  (select count(*) from public.profiles where id = '00000000-0000-0000-0000-00000000000e') = 0,
  'a pending request does not open the full profile');

-- Only the addressee responds; the requester cancels.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect_error(
  $q$select public.respond_friend_request((select id from public.friendships), true)$q$,
  '%not_found%', 'the requester cannot accept their own request');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect_error(
  $q$select public.cancel_friend_request(
       (select id from public.friendships limit 1))$q$,
  '%not_pending%', 'a stranger cannot cancel it');

-- Reject + cooldown
select pg_temp.act_as('00000000-0000-0000-0000-000000000011');
select public.respond_friend_request((select id from public.friendships), false);
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect(
  (select state from public.relationship_with('00000000-0000-0000-0000-000000000011'))
    = 'none', 'a rejection is not shown to the requester');
select pg_temp.expect_error(
  $q$select public.send_friend_request('00000000-0000-0000-0000-000000000011')$q$,
  '%cooldown%', 'no new request for 7 days after a rejection');
reset role;
update public.friendships set responded_at = now() - interval '8 days';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect(
  (public.send_friend_request('00000000-0000-0000-0000-000000000011') ->> 'status') = 'pending',
  'after the cooldown the request can be sent again');

-- The addressee can still ask the rejected person later (no cooldown on their side).
select pg_temp.act_as('00000000-0000-0000-0000-000000000011');
select pg_temp.expect(
  (public.send_friend_request('00000000-0000-0000-0000-00000000000e') ->> 'status')
    = 'accepted', 'crossing requests become a friendship');
reset role;
select pg_temp.expect(
  (select count(*) from public.friendships where status = 'accepted') = 1,
  'one accepted row, no duplicate');

-- Friends ---------------------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect(
  (select count(*) from public.list_friends()) = 1, 'Eva lists Fran as a friend');
select pg_temp.expect(
  (select count(*) from public.profiles where id = '00000000-0000-0000-0000-000000000011') = 1,
  'friends read each other''s profile');
select pg_temp.expect(
  (select count(*) from public.live_locations
   where user_id = '00000000-0000-0000-0000-000000000011') = 0,
  'friendship alone never shows the live location');
select pg_temp.expect_error(
  $q$select public.send_friend_request('00000000-0000-0000-0000-000000000011')$q$,
  '%already_friends%', 'no request between friends');

-- Presence
select public.touch_presence();
select pg_temp.act_as('00000000-0000-0000-0000-000000000011');
select public.touch_presence();
select pg_temp.expect(
  (select last_seen_at from public.list_friends()) is not null,
  'friends see each other''s last activity');
update public.privacy_settings set show_presence = false
  where user_id = '00000000-0000-0000-0000-000000000011';
select pg_temp.expect(
  (select last_seen_at from public.list_friends()) is null,
  'hiding my presence hides theirs too (reciprocal)');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect(
  (select last_seen_at from public.list_friends()) is null,
  'and they no longer see mine');
reset role;
update public.privacy_settings set show_presence = true;

-- Remove friend
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select public.remove_friend('00000000-0000-0000-0000-000000000011');
select pg_temp.expect((select count(*) from public.list_friends()) = 0, 'friendship removed');
select pg_temp.expect(
  (select count(*) from public.profiles where id = '00000000-0000-0000-0000-000000000011') = 0,
  'and the profile is private again');

-- Request policy ---------------------------------------------------------------------------------
reset role;
update public.privacy_settings set request_policy = 'nobody'
  where user_id = '00000000-0000-0000-0000-000000000012';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect_error(
  $q$select public.send_friend_request('00000000-0000-0000-0000-000000000012')$q$,
  '%requests_closed%', '"nadie" refuses every request');
reset role;
update public.privacy_settings set request_policy = 'friends_of_friends'
  where user_id = '00000000-0000-0000-0000-000000000012';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect_error(
  $q$select public.send_friend_request('00000000-0000-0000-0000-000000000012')$q$,
  '%requests_closed%', '"amigos de amigos" refuses a stranger');
-- Fran becomes friends with both Eva and Gus: now Eva and Gus have a mutual friend.
reset role;
insert into public.friendships (requester_id, addressee_id, status) values
  ('00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-00000000000e', 'accepted'),
  ('00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000012', 'accepted');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect(
  (public.send_friend_request('00000000-0000-0000-0000-000000000012') ->> 'status') = 'pending',
  '"amigos de amigos" accepts someone with a mutual friend');
select pg_temp.act_as('00000000-0000-0000-0000-000000000012');
select pg_temp.expect(
  (select mutual_friends from public.list_friend_requests()) = 1,
  'the request shows one mutual friend');
select pg_temp.expect_error(
  $q$select public.cancel_friend_request((select id from public.list_friend_requests()))$q$,
  '%not_pending%', 'only the requester cancels');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select public.cancel_friend_request(
  (select id from public.list_friend_requests() where direction = 'outgoing'));
select pg_temp.expect(
  (select count(*) from public.list_friend_requests()) = 0, 'cancelled requests disappear');

-- Daily limit
reset role;
insert into private.friend_request_log (user_id)
  select '00000000-0000-0000-0000-00000000000b' from generate_series(1, 30);
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect_error(
  $q$select public.send_friend_request('00000000-0000-0000-0000-00000000000e')$q$,
  '%daily_limit%', 'at most 30 requests a day');
reset role;
delete from private.friend_request_log;

-- Blocks -----------------------------------------------------------------------------------------
-- Ana blocks Beto (they share "Nosotros").
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.send_friend_request('00000000-0000-0000-0000-00000000000a');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.block_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select count(*) from public.blocks) = 1, 'I see my block');
select pg_temp.expect((select display_name from public.list_blocked()) = 'Beto',
  'my blocked list shows their name');
select pg_temp.expect(
  (select state from public.relationship_with('00000000-0000-0000-0000-00000000000b'))
    = 'blocked', 'relationship reads blocked for the blocker');
select pg_temp.expect(
  (select count(*) from public.list_friend_requests()) = 0,
  'blocking removes the pending request');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select count(*) from public.blocks) = 0,
  'the blocked person cannot see that they were blocked');
select pg_temp.expect(
  (select state from public.relationship_with('00000000-0000-0000-0000-00000000000a'))
    = 'none', 'for them it reads as no relationship');
select pg_temp.expect_error(
  $q$select public.send_friend_request('00000000-0000-0000-0000-00000000000a')$q$,
  '%not_found%', 'the blocked person cannot send requests (and is not told why)');
select pg_temp.expect(
  (select count(*) from public.live_locations
   where user_id = '00000000-0000-0000-0000-00000000000a') = 0,
  'the blocked person no longer sees my location, even in a shared circle');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect(
  (select count(*) from public.live_locations
   where user_id = '00000000-0000-0000-0000-00000000000b') = 0,
  'and I do not see theirs');
select pg_temp.expect_error(
  $q$select public.send_friend_request('00000000-0000-0000-0000-00000000000b')$q$,
  '%not_found%', 'I cannot send requests to someone I blocked');
select pg_temp.expect_error(
  $q$delete from public.blocks$q$, '%permission denied%',
  'blocks change only through the RPCs');
select public.unblock_user('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(
  (select count(*) from public.live_locations
   where user_id = '00000000-0000-0000-0000-00000000000b') = 1,
  'unblocking restores the shared circle as it was');

-- Circle invitations for friends ------------------------------------------------------------------
reset role;
delete from public.friendships;
insert into public.friendships (requester_id, addressee_id, status) values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-000000000011', 'accepted');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect_error(
  $q$select public.invite_friends_to_circle('10000000-0000-0000-0000-000000000001',
       array['00000000-0000-0000-0000-00000000000e']::uuid[])$q$,
  '%not_friend%', 'only friends can be invited this way');
select pg_temp.expect(
  public.invite_friends_to_circle('10000000-0000-0000-0000-000000000001',
    array['00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000011']::uuid[])
  = 1, 'an admin invites a friend (once)');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect_error(
  $q$select public.invite_friends_to_circle('10000000-0000-0000-0000-000000000001',
       array['00000000-0000-0000-0000-000000000011']::uuid[])$q$,
  '%not_admin%', 'a member who is not admin cannot invite');
select pg_temp.expect((select count(*) from public.circle_requests) = 0,
  'members do not see pending invitations');
select pg_temp.act_as('00000000-0000-0000-0000-000000000011');
select pg_temp.expect(
  (select circle_name from public.list_circle_requests()) = 'Nosotros',
  'the friend sees the invitation with the circle name');
select pg_temp.expect(
  (select count(*) from public.live_locations
   where user_id = '00000000-0000-0000-0000-00000000000a') = 0,
  'an invitation shares nothing until it is accepted');
select pg_temp.expect(
  public.respond_circle_request((select id from public.circle_requests), true)
    = '10000000-0000-0000-0000-000000000001', 'accepting joins the circle');
select pg_temp.expect(
  (select count(*) from public.conversation_members
   where conversation_id = '20000000-0000-0000-0000-000000000001'
     and user_id = '00000000-0000-0000-0000-000000000011') = 1,
  'and its chat, like an invite code');
select pg_temp.expect(
  (select count(*) from public.live_locations
   where user_id = '00000000-0000-0000-0000-00000000000a') = 1,
  'now the circle shares locations as usual');

-- Create a circle with friends in one step; declining leaves no trace.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.create_circle_with_friends('Viaje',
  array['00000000-0000-0000-0000-000000000011']::uuid[]);
select pg_temp.act_as('00000000-0000-0000-0000-000000000011');
select pg_temp.expect(
  public.respond_circle_request(
    (select id from public.list_circle_requests() where circle_name = 'Viaje'), false) is null,
  'declining returns nothing');
select pg_temp.expect(
  (select count(*) from public.circles where name = 'Viaje') = 0,
  'and does not join the circle');

-- Account deletion removes everything social ---------------------------------------------------
reset role;
insert into public.blocks values
  ('00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-00000000000e', now());
delete from auth.users where id = '00000000-0000-0000-0000-000000000012';
select pg_temp.expect(
  (select count(*) from public.friendships
   where '00000000-0000-0000-0000-000000000012' in (requester_id, addressee_id))
  + (select count(*) from public.blocks
     where '00000000-0000-0000-0000-000000000012' in (blocker_id, blocked_id))
  + (select count(*) from public.privacy_settings
     where user_id = '00000000-0000-0000-0000-000000000012') = 0,
  'a deleted account leaves no friendships, blocks or settings');

-- The purge drops old rejections and logs.
insert into public.friendships (requester_id, addressee_id, status, responded_at) values
  ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000e', 'rejected',
   now() - interval '8 days');
select private.purge_old_data();
select pg_temp.expect(
  (select count(*) from public.friendships where status = 'rejected') = 0,
  'the daily purge drops rejections older than the cooldown');
select pg_temp.expect(
  has_table_privilege('authenticated', 'private.friend_request_log', 'select') is false,
  'clients cannot read the request log');
rollback;
