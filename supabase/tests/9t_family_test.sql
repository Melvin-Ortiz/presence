-- Family mode (D37): guardians (adults) and minors in a transparent family circle.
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
create temp table ids (k text primary key, v text);
grant all on ids to authenticated;

begin;
-- Ana (1985) and Beto (1980) are adults, Carla is 13, Eva never gave her year.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000c1', 'carla@example.com',
   format('{"display_name": "Carla Ruiz", "birth_year": "%s"}',
          extract(year from now())::int - 13)::jsonb);
insert into public.profile_private (user_id, birth_year) values
  ('00000000-0000-0000-0000-00000000000a', 1985),
  ('00000000-0000-0000-0000-00000000000b', 1980);
insert into public.live_locations (user_id, lat, lng, recorded_at) values
  ('00000000-0000-0000-0000-0000000000c1', 4.62, -74.06, now() - interval '1 minute');
insert into public.location_history (user_id, lat, lng, recorded_at) values
  ('00000000-0000-0000-0000-0000000000c1', 4.62, -74.06, now() - interval '10 days'),
  ('00000000-0000-0000-0000-0000000000c1', 4.62, -74.06, now() - interval '40 days');
-- A hide Carla set before joining.
insert into public.location_hides (owner_id, viewer_id, until) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000a', 'infinity');

-- Creating: only an adult with a known birth year.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect_error($$select public.create_family_circle('Casa')$$,
  'someone without a birth year cannot create a family circle');
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c1');
select pg_temp.expect_error($$select public.create_family_circle('Casa')$$,
  'a minor cannot create a family circle');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
insert into ids select 'f', public.create_family_circle('Familia');
select pg_temp.expect(
  (select kind = 'family' from public.circles where id = (select v::uuid from ids where k = 'f'))
  and (select family_role = 'guardian' and role = 'admin' from public.circle_members
       where circle_id = (select v::uuid from ids where k = 'f')
         and user_id = '00000000-0000-0000-0000-00000000000a'),
  'the creator is the first guardian');
select pg_temp.expect_error(
  $$select public.create_invite((select v::uuid from ids where k = 'f'))$$,
  'a family circle has no plain invite');
select pg_temp.expect_error(
  $$select public.invite_friends_to_circle((select v::uuid from ids where k = 'f'),
    array['00000000-0000-0000-0000-00000000000b'::uuid])$$,
  'nor friend invitations');
insert into ids select 'child_code',
  public.create_family_invite((select v::uuid from ids where k = 'f'), 'child');
insert into ids select 'guardian_code',
  public.create_family_invite((select v::uuid from ids where k = 'f'), 'guardian');

-- Joining: the right age and the minor's acceptance.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect_error(
  $$select public.join_family_circle((select v from ids where k = 'child_code'), true)$$,
  'an adult cannot join as a minor');
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c1');
select pg_temp.expect_error(
  $$select public.join_family_circle((select v from ids where k = 'guardian_code'), true)$$,
  'a minor cannot join as a guardian');
select pg_temp.expect_error(
  $$select public.join_circle((select v from ids where k = 'child_code'))$$,
  'the minor must first accept the screen');
select pg_temp.expect(
  public.join_family_circle((select v from ids where k = 'child_code'), true)
    = (select v::uuid from ids where k = 'f'),
  'after accepting, the minor joins');
select pg_temp.expect(
  (select family_role = 'child' and role = 'member' and family_consent_at is not null
   from public.circle_members where circle_id = (select v::uuid from ids where k = 'f')
     and user_id = '00000000-0000-0000-0000-0000000000c1'),
  'as a minor, with the acceptance saved');
select pg_temp.expect((select restricted from public.my_family()), 'the app knows she is restricted');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.join_family_circle((select v from ids where k = 'guardian_code'), true);
select pg_temp.expect(
  (select family_role = 'guardian' and role = 'admin' from public.circle_members
   where circle_id = (select v::uuid from ids where k = 'f')
     and user_id = '00000000-0000-0000-0000-00000000000b'),
  'a second guardian joins as admin');

-- What guardians see.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect(
  exists (select 1 from public.live_locations where user_id = '00000000-0000-0000-0000-0000000000c1'),
  'a hide set before joining does not apply to guardians');
reset role;
do $$
declare
  o uuid;
  v uuid;
  seen boolean;
begin
  for o in select user_id from public.live_locations loop
    for v in select id from public.profiles where id <> o loop
      perform set_config('role', 'authenticated', true);
      perform set_config('request.jwt.claim.sub', v::text, true);
      select exists (select 1 from public.live_locations where user_id = o) into seen;
      perform set_config('role', 'none', true);
      if seen is distinct from (v in (select private.location_viewers(o))) then
        raise exception 'FAIL: location_viewers differs from the policy (viewer %, owner %)', v, o;
      end if;
    end loop;
  end loop;
  raise notice 'ok - location_viewers matches the policy in a family circle';
end;
$$;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect(
  (select count(*) from public.location_history
   where user_id = '00000000-0000-0000-0000-0000000000c1') = 1,
  'guardians read 30 days of the minor''s history');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect(
  (select count(*) from public.location_history
   where user_id = '00000000-0000-0000-0000-0000000000c1') = 0,
  'nobody else reads it');

-- What the minor cannot do.
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c1');
select pg_temp.expect_error(
  $$update public.profiles set sharing_paused_until = 'infinity'
    where id = '00000000-0000-0000-0000-0000000000c1'$$,
  'the minor cannot pause for everyone');
select pg_temp.expect_error(
  $$select public.set_circle_pause((select v::uuid from ids where k = 'f'), now() + interval '1 hour')$$,
  'nor pause the family circle');
select pg_temp.expect_error(
  $$select public.set_location_hide('00000000-0000-0000-0000-00000000000a', 'infinity')$$,
  'nor hide from a guardian');
select pg_temp.expect_error(
  $$select public.block_user('00000000-0000-0000-0000-00000000000a')$$,
  'nor block a guardian');
select pg_temp.expect_error(
  $$select public.leave_circle((select v::uuid from ids where k = 'f'))$$,
  'nor leave');
delete from public.circle_members
  where circle_id = (select v::uuid from ids where k = 'f')
    and user_id = '00000000-0000-0000-0000-0000000000c1';
delete from public.location_history where user_id = '00000000-0000-0000-0000-0000000000c1';
select pg_temp.expect(
  (select count(*) from public.location_history
   where user_id = '00000000-0000-0000-0000-0000000000c1') = 2
  and exists (select 1 from public.circle_members
              where circle_id = (select v::uuid from ids where k = 'f')
                and user_id = '00000000-0000-0000-0000-0000000000c1'),
  'nor erase her history or her membership directly');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect_error(
  $$select public.set_circle_admin((select v::uuid from ids where k = 'f'),
    '00000000-0000-0000-0000-0000000000c1', true)$$,
  'a minor is never made admin');

-- Pauses: the minor asks, a guardian decides.
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c1');
insert into ids select 'req',
  public.request_family_pause((select v::uuid from ids where k = 'f'), 60);
select pg_temp.expect_error(
  $$select public.request_family_pause((select v::uuid from ids where k = 'f'), 30)$$,
  'one request at a time');
select pg_temp.expect_error(
  $$select public.request_family_pause((select v::uuid from ids where k = 'f'), 45)$$,
  'only 30, 60 or 120 minutes');
select pg_temp.expect_error(
  $$select public.decide_family_pause((select v::uuid from ids where k = 'req'), true)$$,
  'the minor cannot approve her own pause');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect((select count(*) from public.family_pause_requests) = 0,
  'outsiders do not see requests');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect((select count(*) from public.family_pause_requests) = 1,
  'guardians see the request');
select public.decide_family_pause((select v::uuid from ids where k = 'req'), true);
select pg_temp.expect(
  (select sharing_paused_until between now() + interval '59 minutes' and now() + interval '61 minutes'
   from public.circle_members where circle_id = (select v::uuid from ids where k = 'f')
     and user_id = '00000000-0000-0000-0000-0000000000c1'),
  'an approved pause pauses the minor in the family circle');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.decide_family_pause((select v::uuid from ids where k = 'req'), false);
select pg_temp.expect(
  (select status = 'approved' and decided_by = '00000000-0000-0000-0000-00000000000a'
   from public.family_pause_requests),
  'the first guardian''s answer stands');
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c1');
select public.set_circle_pause((select v::uuid from ids where k = 'f'), null);
select pg_temp.expect(
  (select sharing_paused_until is null from public.circle_members
   where circle_id = (select v::uuid from ids where k = 'f')
     and user_id = '00000000-0000-0000-0000-0000000000c1'),
  'the minor can end a pause early');

-- Notices (no pg_net here: they are no-ops, the bookkeeping still runs).
reset role;
update public.profiles
  set permission_status = '{"location_background": "granted"}'
  where id = '00000000-0000-0000-0000-0000000000c1';
update public.profiles
  set permission_status = '{"location_background": "denied"}'
  where id = '00000000-0000-0000-0000-0000000000c1';
delete from public.live_locations where user_id = '00000000-0000-0000-0000-0000000000c1';
insert into public.live_locations (user_id, lat, lng, recorded_at) values
  ('00000000-0000-0000-0000-0000000000c1', 4.62, -74.06, now() - interval '45 minutes');
select private.check_family();
select private.check_family();
select pg_temp.expect(
  (select count(*) from private.family_alerts
   where child_id = '00000000-0000-0000-0000-0000000000c1') = 1,
  'no location for 30 minutes: guardians are told once');
select private.purge_old_data();
select pg_temp.expect(
  (select count(*) from public.location_history
   where user_id = '00000000-0000-0000-0000-0000000000c1') = 1,
  'a minor''s history is kept 30 days');

-- At 18 every restriction ends by itself.
delete from public.profile_private where user_id = '00000000-0000-0000-0000-0000000000c1';
insert into public.profile_private (user_id, birth_year) values
  ('00000000-0000-0000-0000-0000000000c1', extract(year from now())::int - 18);
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c1');
select pg_temp.expect(not (select restricted from public.my_family()), 'at 18 she is not restricted');
select public.set_location_hide('00000000-0000-0000-0000-00000000000a', 'infinity');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect(
  (select count(*) from public.location_history
   where user_id = '00000000-0000-0000-0000-0000000000c1') = 0
  and not exists (select 1 from public.live_locations
                  where user_id = '00000000-0000-0000-0000-0000000000c1'),
  'and guardians no longer read her history or see her when she hides');
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c1');
select public.leave_circle((select v::uuid from ids where k = 'f'));
select pg_temp.expect(
  not exists (select 1 from public.circle_members
              where user_id = '00000000-0000-0000-0000-0000000000c1'),
  'and she can leave');

-- A family circle without guardians closes.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.leave_circle((select v::uuid from ids where k = 'f'));
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.leave_circle((select v::uuid from ids where k = 'f'));
reset role;
select pg_temp.expect(
  not exists (select 1 from public.circles where id = (select v::uuid from ids where k = 'f')),
  'the circle closes when the last guardian leaves');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
insert into ids select 'f2', public.create_family_circle('Otra');
reset role;
delete from public.circles where id = (select v::uuid from ids where k = 'f2');
select pg_temp.expect(
  not exists (select 1 from public.circles where id = (select v::uuid from ids where k = 'f2')),
  'deleting a family circle still works');
rollback;
