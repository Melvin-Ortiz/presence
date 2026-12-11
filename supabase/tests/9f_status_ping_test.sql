-- Health check used by the uptime monitor and the app.
create function pg_temp.expect(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is distinct from true then raise exception 'FAIL: %', msg; end if;
  raise notice 'ok - %', msg;
end;
$$;

begin;
select set_config('role', 'anon', true), set_config('request.jwt.claim.sub', '', true);
select pg_temp.expect((public.status_ping()->>'ok')::boolean, 'anon can ping');
select pg_temp.expect(public.status_ping() ? 'at', 'ping answers with the time');
select set_config('role', 'authenticated', true),
  set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
select pg_temp.expect((public.status_ping()->>'ok')::boolean, 'signed-in users can ping');
reset role;
select pg_temp.expect(
  (select count(*) = 2 from information_schema.routine_privileges
   where routine_schema = 'public' and routine_name = 'status_ping'
     and grantee in ('anon', 'authenticated')),
  'only anon and authenticated are granted');
rollback;
