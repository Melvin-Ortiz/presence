-- Phase 5: daily purge keeps at most 7 days of history.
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
insert into public.location_history (user_id, lat, lng, recorded_at) values
  ('00000000-0000-0000-0000-00000000000a', 1, 1, now() - interval '8 days'),
  ('00000000-0000-0000-0000-00000000000a', 1, 1, now() - interval '6 days');
insert into public.circle_invites (circle_id, code, created_by, expires_at) values
  ('10000000-0000-0000-0000-000000000001', 'ZZZZZ2', '00000000-0000-0000-0000-00000000000a',
   now() - interval '3 days');
select private.purge_old_data();
select pg_temp.expect(
  not exists (select 1 from public.location_history where recorded_at < now() - interval '7 days'),
  'history older than 7 days is purged');
select pg_temp.expect(
  exists (select 1 from public.location_history where recorded_at > now() - interval '7 days'),
  'recent history is kept');
select pg_temp.expect(
  not exists (select 1 from public.circle_invites where code = 'ZZZZZ2'),
  'long-expired invites are purged');

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', true);
select pg_temp.expect_error('select private.purge_old_data()', 'clients cannot run the purge');
rollback;
