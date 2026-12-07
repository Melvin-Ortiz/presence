-- v2, bloque 6: emoji avatar and status line follow the profiles RLS.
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

-- Ana (a) and Beto (b) share a circle; Eva (e) is outside it.
begin;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
update public.profiles set avatar_emoji = '🦊', status_text = 'En el trabajo'
  where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.expect(
  (select avatar_emoji = '🦊' and status_text = 'En el trabajo' from public.profiles
   where id = '00000000-0000-0000-0000-00000000000a'),
  'Ana sets her own emoji and status');

update public.profiles set status_text = 'hackeado'
  where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.expect(
  (select status_text is null from public.profiles
   where id = '00000000-0000-0000-0000-00000000000b'),
  'Ana cannot change Beto''s status');

select pg_temp.expect_error(
  $$update public.profiles set status_text = repeat('x', 61)
    where id = '00000000-0000-0000-0000-00000000000a'$$,
  'status longer than 60 characters is rejected');
select pg_temp.expect_error(
  $$update public.profiles set status_text = '   '
    where id = '00000000-0000-0000-0000-00000000000a'$$,
  'blank status is rejected (use null)');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(
  (select status_text = 'En el trabajo' from public.profiles
   where id = '00000000-0000-0000-0000-00000000000a'),
  'Beto (same circle) sees Ana''s status');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect(
  not exists (select 1 from public.profiles where id = '00000000-0000-0000-0000-00000000000a'),
  'Eva (other circle) cannot read Ana''s profile');
rollback;
