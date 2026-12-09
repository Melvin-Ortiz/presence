-- Failed invite-code guesses are limited per account.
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
-- Ana (a) admin of "Nosotros" makes a real code; Eva (e) is an outsider.
insert into public.circle_invites (circle_id, code, created_by) values
  ('10000000-0000-0000-0000-000000000001', 'THRTL2', '00000000-0000-0000-0000-00000000000a');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select public.join_circle('WRONG' || n) from generate_series(2, 9) n;  -- 8 misses
select public.join_circle('ZZZZZ2'), public.join_circle('ZZZZZ3');      -- 10 misses
reset role;
select pg_temp.expect(
  (select count(*) from private.join_attempts
   where user_id = '00000000-0000-0000-0000-00000000000e') = 10,
  'each wrong code is recorded');
select pg_temp.expect(
  has_table_privilege('authenticated', 'private.join_attempts', 'select') is false,
  'clients cannot read the attempts');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect_error('select public.join_circle(''THRTL2'')', '%too_many_attempts%',
  'after 10 misses even a valid code is refused');
reset role;
select pg_temp.expect(
  (select used_at from public.circle_invites where code = 'THRTL2') is null,
  'the refused code is not burnt');

-- The window slides: old attempts stop counting.
update private.join_attempts set attempted_at = now() - interval '16 minutes';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect(
  public.join_circle('THRTL2') = '10000000-0000-0000-0000-000000000001',
  'after 15 minutes the valid code works');

-- The daily purge only drops attempts older than a day.
reset role;
select private.purge_old_data();
select pg_temp.expect(
  (select count(*) from private.join_attempts
   where user_id = '00000000-0000-0000-0000-00000000000e') = 10,
  'the purge keeps attempts from the last day');
rollback;
