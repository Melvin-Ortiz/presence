-- "Permitir que me sigan": owner-only setting, circle-mates see only who opted out.
create function pg_temp.expect(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is distinct from true then raise exception 'FAIL: %', msg; end if;
  raise notice 'ok - %', msg;
end;
$$;

begin;
select pg_temp.expect(
  (select bool_and(allow_follow) from public.privacy_settings),
  'everyone can be followed by default');

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', true);
update public.privacy_settings set allow_follow = false;
select pg_temp.expect(
  (select not allow_follow from public.privacy_settings), 'Beto turns following off');

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', true);
select pg_temp.expect(
  array(select public.unfollowable_members('10000000-0000-0000-0000-000000000001'))
    = array['00000000-0000-0000-0000-00000000000b'::uuid],
  'Ana learns Beto cannot be followed in their circle');
update public.privacy_settings set allow_follow = false
  where user_id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.expect(
  (select count(*) from public.privacy_settings) = 1,
  'Ana still cannot read or change Beto''s settings');

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000e', true);
select pg_temp.expect(
  not exists (select public.unfollowable_members('10000000-0000-0000-0000-000000000001')),
  'an outsider learns nothing about the circle');
rollback;
