-- Admin user list: only admins can read it. Fixtures: Ana (a), Beto (b), Eva (e).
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
insert into private.admins (user_id) values ('00000000-0000-0000-0000-00000000000a');

-- Counted as the owner: a client would only see its own profiles under RLS.
create temp table everyone as select count(*)::int as n from public.profiles;
grant select on everyone to authenticated;

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect_error($$select public.admin_users()$$, '%not_admin%',
  'a regular user cannot list users');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect(
  ((public.admin_users()->>'total')::int = (select n from everyone)),
  'the admin sees the total');
select pg_temp.expect(
  (jsonb_array_length(public.admin_users()->'users') = (select n from everyone)),
  'the admin sees every person');
select pg_temp.expect(
  (select (u->>'is_admin')::boolean
     from jsonb_array_elements(public.admin_users()->'users') u
    where u->>'email' = 'ana@example.com'),
  'admins are flagged');
select pg_temp.expect(
  jsonb_array_length(public.admin_users(1, 0)->'users') = 1,
  'the page size is respected');

reset role;
select pg_temp.expect(
  not has_function_privilege('anon', 'public.admin_users(integer, integer)', 'execute'),
  'anonymous clients cannot call it');
rollback;
