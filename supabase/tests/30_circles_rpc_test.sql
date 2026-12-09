-- Phase 1 RPCs: create circle, invite, join, leave, admin hand-over, account deletion.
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

-- Users: Ana (a), Beto (b), Eva (e) from fixtures; plus Caro (c) with no circle.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000c', 'caro@example.com', '{"display_name":"Caro"}');

-- create_circle -------------------------------------------------------------
begin;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000c');
create temp table t_ids (circle uuid, code text) on commit drop;
grant all on t_ids to authenticated;
insert into t_ids (circle) select public.create_circle('Casa');
select pg_temp.expect(
  (select role from public.circle_members cm join t_ids on cm.circle_id = t_ids.circle
     where cm.user_id = '00000000-0000-0000-0000-00000000000c') = 'admin',
  'create_circle makes the creator admin');
select pg_temp.expect(
  (select count(*) from public.conversations c join t_ids on c.circle_id = t_ids.circle
     where c.kind = 'circle') = 1,
  'create_circle creates the circle chat');
select pg_temp.expect(
  exists (select 1 from public.conversation_members cm
          join public.conversations c on c.id = cm.conversation_id
          join t_ids on c.circle_id = t_ids.circle
          where cm.user_id = '00000000-0000-0000-0000-00000000000c'),
  'creator is a member of the circle chat');

-- create_invite ---------------------------------------------------------------
update t_ids set code = public.create_invite(circle);
select pg_temp.expect((select code ~ '^[A-HJ-NP-Z2-9]{6}$' from t_ids),
  'invite code has 6 unambiguous characters');

-- join_circle (Eva) -----------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect_error(
  format('select public.create_invite(%L)', (select circle from t_ids)),
  'non-member cannot create invites');
select pg_temp.expect(
  public.join_circle(lower((select code from t_ids))) = (select circle from t_ids),
  'join_circle accepts the code case-insensitively');
select pg_temp.expect(
  (select count(*) from public.circle_members cm join t_ids on cm.circle_id = t_ids.circle) = 2,
  'Eva is now a member and sees both members');
select pg_temp.expect(
  (select count(*) from public.conversations c join t_ids on c.circle_id = t_ids.circle) = 1,
  'Eva sees the circle chat');
select pg_temp.expect_error(
  format('select public.create_invite(%L)', (select circle from t_ids)),
  'a plain member cannot create invites');

-- reused code ------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(
  public.join_circle((select code from t_ids)) is null,
  'a used code cannot be redeemed again');
select pg_temp.expect(
  public.join_circle('ZZZZZZ') is null, 'an unknown code is rejected');

-- leave_circle ------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select public.leave_circle((select circle from t_ids));
select pg_temp.expect(
  (select count(*) from public.conversations c join t_ids on c.circle_id = t_ids.circle) = 0,
  'after leaving, Eva no longer sees the circle chat');
reset role;
select pg_temp.expect(
  not exists (select 1 from public.conversation_members cm
              join public.conversations c on c.id = cm.conversation_id
              join t_ids on c.circle_id = t_ids.circle
              where cm.user_id = '00000000-0000-0000-0000-00000000000e'),
  'leaving removes the chat membership too');
rollback;

-- expired invite ------------------------------------------------------------------
begin;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
create temp table t_code (code text) on commit drop;
grant all on t_code to authenticated;
insert into t_code select public.create_invite('10000000-0000-0000-0000-000000000001');
reset role;
update public.circle_invites set expires_at = now() - interval '1 second';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect(
  public.join_circle((select code from t_code)) is null,
  'an expired code is rejected');
reset role;
select pg_temp.expect(
  not exists (select 1 from public.circle_members
              where user_id = '00000000-0000-0000-0000-00000000000e'
                and circle_id = '10000000-0000-0000-0000-000000000001'),
  'a rejected code adds no membership');
rollback;

-- clients cannot create circles or memberships directly -------------------------
begin;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect_error(
  'insert into public.circles (name, created_by) values (''X'', ''00000000-0000-0000-0000-00000000000e'')',
  'circles cannot be inserted directly');
select pg_temp.expect_error(
  'insert into public.circle_members (circle_id, user_id) values (''10000000-0000-0000-0000-000000000001'', ''00000000-0000-0000-0000-00000000000e'')',
  'outsider cannot add herself to a circle');
rollback;

-- admin expels a member: the member loses the chat too ---------------------------
begin;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
delete from public.circle_members
  where circle_id = '10000000-0000-0000-0000-000000000001'
    and user_id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select count(*) from public.messages) = 0,
  'an expelled member can no longer read the circle chat');
select pg_temp.expect(
  not exists (select 1 from public.live_locations where user_id = '00000000-0000-0000-0000-00000000000a'),
  'an expelled member can no longer see locations');
rollback;

-- a member cannot expel others ------------------------------------------------------
begin;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
delete from public.circle_members where user_id = '00000000-0000-0000-0000-00000000000a';
reset role;
select pg_temp.expect(
  (select count(*) from public.circle_members where circle_id = '10000000-0000-0000-0000-000000000001') = 2,
  'a plain member cannot remove other members');
rollback;

-- account deletion of the creator keeps the circle for the others ------------------
begin;
delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.expect(
  exists (select 1 from public.circles where id = '10000000-0000-0000-0000-000000000001'),
  'deleting the creator''s account keeps the circle');
select pg_temp.expect(
  (select role from public.circle_members where user_id = '00000000-0000-0000-0000-00000000000b') = 'admin',
  'the remaining member becomes admin');
select pg_temp.expect(
  not exists (select 1 from public.messages where sender_id = '00000000-0000-0000-0000-00000000000a')
  and not exists (select 1 from public.live_locations where user_id = '00000000-0000-0000-0000-00000000000a')
  and not exists (select 1 from public.location_history where user_id = '00000000-0000-0000-0000-00000000000a'),
  'account deletion removes own messages and locations');
rollback;

-- last member leaving deletes the circle -------------------------------------------
begin;
delete from public.circle_members where user_id = '00000000-0000-0000-0000-00000000000b';
delete from public.circle_members where user_id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.expect(
  not exists (select 1 from public.circles where id = '10000000-0000-0000-0000-000000000001'),
  'an empty circle is deleted');
rollback;

-- avatars: each person writes only in her folder ------------------------------------
begin;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
insert into storage.objects (bucket_id, name) values ('avatars', '00000000-0000-0000-0000-00000000000b/avatar.jpg');
select pg_temp.expect_error(
  'insert into storage.objects (bucket_id, name) values (''avatars'', ''00000000-0000-0000-0000-00000000000a/avatar.jpg'')',
  'nobody can write another person''s avatar');
rollback;

-- anon cannot call RPCs ---------------------------------------------------------------
begin;
set local role anon;
select pg_temp.expect_error('select public.join_circle(''ABCDEF'')', 'anon cannot call join_circle');
rollback;
