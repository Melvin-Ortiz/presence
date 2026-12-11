-- Reports about a circle. Fixtures: Ana created "Nosotros"; Beto is a member; Eva is an outsider;
-- Moe (…14) is a moderator.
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
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-000000000014', 'moe@example.com', '{"display_name":"Moe"}');
insert into private.moderators (user_id) values ('00000000-0000-0000-0000-000000000014');
create temp table t (k text primary key, v uuid);
grant all on t to authenticated;

-- Who can report ---------------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect_error(
  $q$select public.report_circle('10000000-0000-0000-0000-000000000001', 'spam')$q$,
  '%not_found%', 'an outsider cannot report a circle (and cannot tell it exists)');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect_error(
  $q$select public.report_circle('10000000-0000-0000-0000-000000000001', 'spam')$q$,
  '%self_report%', 'the creator cannot report their own circle');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect_error(
  $q$select public.report_circle('10000000-0000-0000-0000-000000000001', 'boring')$q$,
  '%invalid_reason%', 'the reason must be one of the list');
insert into t values ('report', public.report_circle(
  '10000000-0000-0000-0000-000000000001', 'harassment', ' Nombre ofensivo '));
select pg_temp.expect(
  public.report_circle('10000000-0000-0000-0000-000000000001', 'harassment')
    = (select v from t where k = 'report'),
  'the same open report twice is not duplicated');
select pg_temp.expect(
  (select count(*) = 1 and bool_and(target_name = '«Nosotros»') from public.my_reports()),
  'the reporter sees the circle name in their reports');
select pg_temp.expect(
  (select comment = 'Nombre ofensivo' and priority = 3 and message_id is null
          and target_user_id = '00000000-0000-0000-0000-00000000000a'
          and evidence->0->>'body' like 'Círculo «Nosotros» · 2 personas%'
   from public.reports where id = (select v from t where k = 'report')),
  'the report targets the creator and keeps a snapshot of the circle');

-- Moderators -------------------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-000000000014');
select pg_temp.expect(
  (select circle_name = 'Nosotros' and target_name = 'Ana' from public.mod_list_reports('new') limit 1),
  'the queue names the circle');
select pg_temp.expect(
  (select circle_name = 'Nosotros' and status = 'in_review'
   from public.mod_get_report((select v from t where k = 'report'))),
  'opening a circle report shows the circle and claims it');
select pg_temp.expect_error(
  $q$select public.mod_take_action('00000000-0000-0000-0000-00000000000a', 'remove_content', 'harassment', 'x')$q$,
  '%not_found%', 'remove_content without a message needs a circle report');
select public.mod_take_action(
  '00000000-0000-0000-0000-00000000000a', 'remove_content', 'harassment',
  'El nombre del círculo ofende a otras personas.', (select v from t where k = 'report'));
reset role;
select pg_temp.expect(
  (select name = 'Círculo' from public.circles where id = '10000000-0000-0000-0000-000000000001'),
  'removing a circle''s content renames it to a neutral name');
select pg_temp.expect(
  (select status = 'resolved' and resolution = 'action_taken' from public.reports
   where id = (select v from t where k = 'report')),
  'acting resolves the circle report');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect(
  (select count(*) = 1 and bool_and(action = 'remove_content' and can_appeal)
   from public.my_moderation_notices()),
  'the creator gets a notice and can appeal');

-- Grants -----------------------------------------------------------------------------------------
reset role;
select pg_temp.expect(
  not has_function_privilege('anon', 'public.report_circle(uuid, text, text)', 'execute'),
  'anonymous clients cannot report circles');
select pg_temp.expect(
  not has_function_privilege('anon', 'public.mod_get_report(uuid)', 'execute'),
  'the queue stays closed to anonymous clients');

rollback;
