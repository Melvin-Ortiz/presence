-- Push tokens: closed table, owner-only registration, tokens move with the signed-in account.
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
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect_error(
  $q$select public.register_push_token('not-a-token')$q$,
  '%invalid_token%', 'only Expo push tokens are accepted');
select public.register_push_token('ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]');
select pg_temp.expect_error(
  $q$select * from public.push_tokens$q$,
  '%permission denied%', 'clients cannot read tokens, not even their own');
select pg_temp.expect_error(
  $q$insert into public.push_tokens (token, user_id) values ('ExponentPushToken[bbbbbbbbbbbbbbbbbbbbbb]', '00000000-0000-0000-0000-00000000000a')$q$,
  '%permission denied%', 'clients cannot write the table directly');

-- The same phone, another account: the token moves.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.register_push_token('ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]');
reset role;
select pg_temp.expect(
  (select user_id = '00000000-0000-0000-0000-00000000000b' from public.push_tokens
   where token = 'ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]'),
  'a token follows the account that is signed in');

-- Nobody removes someone else's token.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.unregister_push_token('ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]');
reset role;
select pg_temp.expect(
  (select count(*) = 1 from public.push_tokens),
  'unregistering a token that is not mine does nothing');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.unregister_push_token('ExponentPushToken[aaaaaaaaaaaaaaaaaaaaaa]');
reset role;
select pg_temp.expect((select count(*) = 0 from public.push_tokens), 'I can remove my own token');

-- At most 5 devices per person; the oldest go first.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.register_push_token('ExponentPushToken[device-' || g || '-xxxxxxxx]')
  from generate_series(1, 7) g;
reset role;
select pg_temp.expect(
  (select count(*) = 5 from public.push_tokens where user_id = '00000000-0000-0000-0000-00000000000a'),
  'a person keeps at most 5 devices');

-- Deleting the account deletes its tokens.
delete from public.profiles where id = '00000000-0000-0000-0000-00000000000a';
select pg_temp.expect((select count(*) = 0 from public.push_tokens), 'tokens go with the account');

select pg_temp.expect(
  not has_function_privilege('anon', 'public.register_push_token(text)', 'execute'),
  'anonymous clients cannot register tokens');
rollback;
