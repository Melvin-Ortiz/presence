-- Circle detail: revoking unused invite codes.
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

-- Ana (a) is admin of "Nosotros", Beto (b) a member.
begin;
insert into public.circle_invites (circle_id, code, created_by) values
  ('10000000-0000-0000-0000-000000000001', 'RVKAA2', '00000000-0000-0000-0000-00000000000a'),
  ('10000000-0000-0000-0000-000000000001', 'RVKBB3', '00000000-0000-0000-0000-00000000000a');
update public.circle_invites set used_by = '00000000-0000-0000-0000-00000000000b', used_at = now()
  where code = 'RVKBB3';

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
delete from public.circle_invites where code = 'RVKAA2';
reset role;
select pg_temp.expect(
  exists (select 1 from public.circle_invites where code = 'RVKAA2'),
  'a member cannot revoke an invite');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
delete from public.circle_invites where code = 'RVKAA2';
reset role;
select pg_temp.expect(
  exists (select 1 from public.circle_invites where code = 'RVKAA2'),
  'an outsider cannot revoke an invite');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
delete from public.circle_invites where code in ('RVKAA2', 'RVKBB3');
reset role;
select pg_temp.expect(
  not exists (select 1 from public.circle_invites where code = 'RVKAA2'),
  'the admin can revoke an unused invite');
select pg_temp.expect(
  exists (select 1 from public.circle_invites where code = 'RVKBB3'),
  'a used invite is kept');
rollback;
