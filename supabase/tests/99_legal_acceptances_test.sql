-- Legal acceptances: recorded at sign-up, private to their owner, never rewritten.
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

begin;
-- Sign-up with the form's acceptances, plus junk that must be ignored.
insert into auth.users (id, email, raw_user_meta_data) values (
  '00000000-0000-0000-0000-0000000000c1', 'carla@example.com',
  '{"display_name": "Carla", "legal": {"terminos": "1.0", "privacidad": "1.0",
    "otro": "1.0", "menores": "x; drop table"}}'
);
select pg_temp.expect(
  (select count(*) from public.legal_acceptances
   where user_id = '00000000-0000-0000-0000-0000000000c1') = 2,
  'sign-up records the accepted terms and privacy policy only');
select pg_temp.expect(
  (select bool_and(accepted_at > now() - interval '1 minute') from public.legal_acceptances
   where user_id = '00000000-0000-0000-0000-0000000000c1'),
  'acceptances carry the server time');

-- Sign-up without acceptances still works (the app asks later).
insert into auth.users (id, email, raw_user_meta_data) values (
  '00000000-0000-0000-0000-0000000000c2', 'dario@example.com', '{"legal": "yes"}');
select pg_temp.expect(
  exists (select 1 from public.profiles where id = '00000000-0000-0000-0000-0000000000c2')
  and not exists (select 1 from public.legal_acceptances
                  where user_id = '00000000-0000-0000-0000-0000000000c2'),
  'sign-up without acceptances creates the account and no acceptance');

-- Each person sees and writes only their own acceptances.
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c2');
select pg_temp.expect((select count(*) from public.legal_acceptances) = 0,
  'nobody sees someone else''s acceptances');
select pg_temp.expect_error(
  $$insert into public.legal_acceptances (user_id, document, version, accepted_at)
    values ('00000000-0000-0000-0000-0000000000c2', 'terminos', '1.0', '2000-01-01')$$,
  'a client cannot set the time of acceptance');
insert into public.legal_acceptances (user_id, document, version)
  values ('00000000-0000-0000-0000-0000000000c2', 'terminos', '1.0')
  on conflict do nothing;
insert into public.legal_acceptances (user_id, document, version)
  values ('00000000-0000-0000-0000-0000000000c2', 'terminos', '1.0')
  on conflict do nothing;
select pg_temp.expect(
  (select count(*) = 1 and bool_and(accepted_at > now() - interval '1 minute')
   from public.legal_acceptances),
  'a person records their own acceptance once, at server time');
select pg_temp.expect_error(
  $$insert into public.legal_acceptances (user_id, document, version)
    values ('00000000-0000-0000-0000-0000000000c1', 'privacidad', '2.0')$$,
  'cannot accept on behalf of someone else');
select pg_temp.expect_error(
  $$insert into public.legal_acceptances (user_id, document, version)
    values ('00000000-0000-0000-0000-0000000000c2', 'inventado', '1.0')$$,
  'unknown documents are rejected');
select pg_temp.expect_error(
  $$insert into public.legal_acceptances (user_id, document, version)
    values ('00000000-0000-0000-0000-0000000000c2', 'privacidad', 'v1')$$,
  'malformed versions are rejected');
select pg_temp.expect_error(
  $$update public.legal_acceptances set version = '9.9'$$,
  'acceptances cannot be rewritten');
select pg_temp.expect_error($$delete from public.legal_acceptances$$,
  'acceptances cannot be deleted by their owner');

select set_config('role', 'anon', true);
select pg_temp.expect_error($$select count(*) from public.legal_acceptances$$,
  'anon cannot read acceptances');

-- Deleting the account deletes its acceptances.
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-0000000000c1';
select pg_temp.expect(
  not exists (select 1 from public.legal_acceptances
              where user_id = '00000000-0000-0000-0000-0000000000c1'),
  'acceptances go away with the account');
rollback;
