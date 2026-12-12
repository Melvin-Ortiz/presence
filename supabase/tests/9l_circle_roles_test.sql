-- Circle roles: owner, admins and members; emblem; circle photos.
create function pg_temp.act_as(u uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claim.sub', u::text, true);
end;
$$;
create function pg_temp.as_admin() returns void language plpgsql as $$
begin
  perform set_config('role', 'postgres', true);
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

-- Ana (owner, fixtures), Beto (member), plus Caro and Dani joining "Nosotros".
begin;
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000f1', 'caro2@example.com', '{"display_name":"Caro"}'),
  ('00000000-0000-0000-0000-0000000000f2', 'dani@example.com', '{"display_name":"Dani"}');
insert into public.circle_members (circle_id, user_id, role, joined_at) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000f1', 'member', now()),
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000f2', 'member', now() + interval '1 second');

select pg_temp.expect(
  (select owner_id from public.circles where id = '10000000-0000-0000-0000-000000000001')
    = '00000000-0000-0000-0000-00000000000a',
  'the creator owns the circle');

-- Only the owner makes admins.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect_error(
  $$select public.set_circle_admin('10000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-0000000000f1', true)$$,
  'a member cannot make admins');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.set_circle_admin('10000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-00000000000b', true);
select pg_temp.expect(
  (select role from public.circle_members where user_id = '00000000-0000-0000-0000-00000000000b'
     and circle_id = '10000000-0000-0000-0000-000000000001') = 'admin',
  'the owner makes Beto admin');
select pg_temp.expect_error(
  $$select public.set_circle_admin('10000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-00000000000a', false)$$,
  'the owner stays admin');

-- An admin cannot make admins, remove another admin or close the circle; can remove members.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect_error(
  $$select public.set_circle_admin('10000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-0000000000f1', true)$$,
  'an admin cannot make admins');
delete from public.circle_members
  where circle_id = '10000000-0000-0000-0000-000000000001'
    and user_id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.expect(
  (select count(*) from public.circle_members
   where circle_id = '10000000-0000-0000-0000-000000000001'
     and user_id = '00000000-0000-0000-0000-00000000000a') = 1,
  'an admin cannot remove another admin');
delete from public.circles where id = '10000000-0000-0000-0000-000000000001';
select pg_temp.expect(
  exists (select 1 from public.circles where id = '10000000-0000-0000-0000-000000000001'),
  'an admin cannot close the circle');
delete from public.circle_members
  where circle_id = '10000000-0000-0000-0000-000000000001'
    and user_id = '00000000-0000-0000-0000-0000000000f2';
select pg_temp.expect(
  not exists (select 1 from public.circle_members
   where circle_id = '10000000-0000-0000-0000-000000000001'
     and user_id = '00000000-0000-0000-0000-0000000000f2'),
  'an admin removes a member');

-- Admins edit only the name and the emblem.
update public.circles set emblem = 'g:3' where id = '10000000-0000-0000-0000-000000000001';
select pg_temp.expect(
  (select emblem from public.circles where id = '10000000-0000-0000-0000-000000000001') = 'g:3',
  'an admin changes the emblem');
select pg_temp.expect_error(
  $$update public.circles set owner_id = '00000000-0000-0000-0000-00000000000b'
    where id = '10000000-0000-0000-0000-000000000001'$$,
  'an admin cannot take ownership');
select pg_temp.expect_error(
  $$update public.circles set created_by = '00000000-0000-0000-0000-00000000000b'
    where id = '10000000-0000-0000-0000-000000000001'$$,
  'an admin cannot rewrite the creator');
select pg_temp.expect_error(
  $$update public.circles set emblem = 'p:10000000-0000-0000-0000-000000000099/x.jpg'
    where id = '10000000-0000-0000-0000-000000000001'$$,
  'a photo emblem must live in the circle''s own folder');

-- Circle photos: admins write in their circle's folder only.
insert into storage.objects (bucket_id, name, owner)
  values ('circle-photos', '10000000-0000-0000-0000-000000000001/a.jpg',
          '00000000-0000-0000-0000-00000000000b');
select pg_temp.expect_error(
  $$insert into storage.objects (bucket_id, name, owner)
    values ('circle-photos', '10000000-0000-0000-0000-000000000099/a.jpg',
            '00000000-0000-0000-0000-00000000000b')$$,
  'nobody writes photos for a circle they do not run');
select pg_temp.act_as('00000000-0000-0000-0000-0000000000f1');
select pg_temp.expect_error(
  $$insert into storage.objects (bucket_id, name, owner)
    values ('circle-photos', '10000000-0000-0000-0000-000000000001/b.jpg',
            '00000000-0000-0000-0000-0000000000f1')$$,
  'a member cannot change the circle photo');

-- The owner removes an admin; when the owner leaves, the oldest admin takes over.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.set_circle_admin('10000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-0000000000f1', true);
select public.leave_circle('10000000-0000-0000-0000-000000000001');
select pg_temp.as_admin();
select pg_temp.expect(
  (select owner_id from public.circles where id = '10000000-0000-0000-0000-000000000001')
    = '00000000-0000-0000-0000-00000000000b',
  'the longest-standing admin inherits the circle');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
delete from public.circle_members
  where circle_id = '10000000-0000-0000-0000-000000000001'
    and user_id = '00000000-0000-0000-0000-0000000000f1';
select pg_temp.as_admin();
select pg_temp.expect(
  not exists (select 1 from public.circle_members
   where circle_id = '10000000-0000-0000-0000-000000000001'
     and user_id = '00000000-0000-0000-0000-0000000000f1'),
  'the new owner can remove an admin');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
delete from public.circles where id = '10000000-0000-0000-0000-000000000001';
select pg_temp.as_admin();
select pg_temp.expect(
  not exists (select 1 from public.circles where id = '10000000-0000-0000-0000-000000000001'),
  'the owner closes the circle');
rollback;
