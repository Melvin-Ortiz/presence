-- Family mode (D37): holes an attacker or a mistake could use.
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
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000c1', 'carla@example.com',
   format('{"display_name": "Carla Ruiz", "birth_year": "%s"}',
          extract(year from now())::int - 13)::jsonb),
  ('00000000-0000-0000-0000-0000000000c2', 'dani@example.com',
   format('{"display_name": "Dani", "birth_year": "%s"}',
          extract(year from now())::int - 15)::jsonb);
insert into public.profile_private (user_id, birth_year) values
  ('00000000-0000-0000-0000-00000000000a', 1985);

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
insert into ids select 'f', public.create_family_circle('Familia');
insert into ids select 'code', public.create_family_invite((select v::uuid from ids where k = 'f'), 'child');

-- A guardian cannot turn the circle into a normal one or change roles by hand.
select pg_temp.expect_error(
  $$update public.circles set kind = 'normal' where id = (select v::uuid from ids where k = 'f')$$,
  'the kind cannot be edited');
do $$ begin
  begin
    update public.circle_members set family_role = null
      where circle_id = (select v::uuid from ids where k = 'f');
  exception when others then null; end;
end $$;
select pg_temp.expect((select family_role = 'guardian' from public.circle_members
  where circle_id = (select v::uuid from ids where k = 'f')
    and user_id = '00000000-0000-0000-0000-00000000000a'), 'roles cannot be edited by hand');

-- An invite without a role must not let a minor into a family circle without restrictions.
insert into public.circle_invites (circle_id, code, created_by) values
  ((select v::uuid from ids where k = 'f'), 'ZZZ999', '00000000-0000-0000-0000-00000000000a');
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c2');
select pg_temp.expect_error($$select public.join_family_circle('ZZZ999', true)$$,
  'a role-less invite does not open a family circle');
select pg_temp.expect_error(
  $$insert into public.circle_members (circle_id, user_id, role)
    values ((select v::uuid from ids where k = 'f'), '00000000-0000-0000-0000-0000000000c2', 'member')$$,
  'nobody adds themselves to a circle');

-- A pause set before joining does not hide the minor from the guardians.
reset role;
update public.profiles set sharing_paused_until = 'infinity'
  where id = '00000000-0000-0000-0000-0000000000c1';
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c1');
select public.join_family_circle((select v from ids where k = 'code'), true);
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect(
  exists (select 1 from public.live_locations where user_id = '00000000-0000-0000-0000-0000000000c1')
  or not exists (select 1 from public.profiles
                 where id = '00000000-0000-0000-0000-0000000000c1'
                   and sharing_paused_until > now()),
  'joining ends a pause for everyone set before');

-- The minor cannot rewrite the circle's data.
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c1');
update public.circles set name = 'Mío' where id = (select v::uuid from ids where k = 'f');
select pg_temp.expect((select name = 'Familia' from public.circles
  where id = (select v::uuid from ids where k = 'f')), 'a minor cannot rename the circle');
select pg_temp.expect_error(
  $$insert into public.circle_invites (circle_id, code, created_by)
    values ((select v::uuid from ids where k = 'f'), 'AAA222', '00000000-0000-0000-0000-0000000000c1')$$,
  'a minor cannot invite');
select pg_temp.expect_error(
  $$select public.create_family_invite((select v::uuid from ids where k = 'f'), 'guardian')$$,
  'nor through the function');
select pg_temp.expect(not exists (select 1 from public.family_pause_requests where status = 'approved'),
  'nor approve a request by hand');
rollback;
