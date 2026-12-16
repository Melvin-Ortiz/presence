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
create function pg_temp.sees(viewer uuid, owner uuid) returns boolean language plpgsql as $$
begin
  perform pg_temp.act_as(viewer);
  return exists (select 1 from public.live_locations where user_id = owner);
end;
$$;

begin;
-- Ana (a) and Beto (b) share "Nosotros"; Eva (e) is an outsider.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.set_location_hide('00000000-0000-0000-0000-00000000000b', 'infinity');
select pg_temp.expect(
  not pg_temp.sees('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000a'),
  'the hidden person no longer sees the location');
select pg_temp.expect(
  (select until from public.hidden_from_me()
   where user_id = '00000000-0000-0000-0000-00000000000a') = 'infinity',
  'the hidden person learns only that she shows as paused');
select pg_temp.expect(
  not exists (select 1 from public.location_hides),
  'the hidden person cannot read the list');
select pg_temp.expect(
  pg_temp.sees('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a'),
  'she still sees her own location');

-- Another member of the same circle still sees her.
reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000f9', 'hides-caro@example.com');
insert into public.circle_members (circle_id, user_id, role) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000f9', 'member');
insert into public.live_locations (user_id, lat, lng, recorded_at) values
  ('00000000-0000-0000-0000-0000000000f9', 4.62, -74.06, now());
select pg_temp.expect(
  pg_temp.sees('00000000-0000-0000-0000-0000000000f9', '00000000-0000-0000-0000-00000000000a'),
  'others in the circle still see her');

-- The owner reads her list; nobody writes it directly or for someone else.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect(
  (select count(*) from public.location_hides) = 1, 'the owner reads her own list');
select pg_temp.expect_error(
  $$insert into public.location_hides (owner_id, viewer_id, until)
    values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000a', 'infinity')$$,
  'nobody writes the list directly');
select pg_temp.expect_error(
  $$select public.set_location_hide('00000000-0000-0000-0000-00000000000a', 'infinity')$$,
  'cannot hide from yourself');
select pg_temp.expect_error(
  $$select public.set_location_hide('00000000-0000-0000-0000-00000000000b', now() - interval '1 minute')$$,
  'cannot set a hide that already ended');

-- An ended hide shows her again; showing again removes the row.
reset role;
update public.location_hides set until = now() - interval '1 second';
select pg_temp.expect(
  pg_temp.sees('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000a'),
  'the location is visible again when the hide ends');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.set_location_hide('00000000-0000-0000-0000-00000000000b', now() + interval '1 hour');
select public.set_location_hide('00000000-0000-0000-0000-00000000000b', null);
select pg_temp.expect(
  pg_temp.sees('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000a'),
  'showing herself again makes it visible at once');
rollback;
