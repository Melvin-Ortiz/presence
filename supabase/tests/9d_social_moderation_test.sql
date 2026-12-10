-- Social phase 4: reports, moderator queue, actions, audit log, appeals, spam filters.
-- Fixtures: Ana (a) and Beto (b) share "Nosotros" (circle chat 2…1); Eva (e) is an outsider.
-- Moe (…14) is a moderator; Fran (…11) and Gus (…12) have no circle.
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
  ('00000000-0000-0000-0000-000000000011', 'fran@example.com', '{"display_name":"Fran"}'),
  ('00000000-0000-0000-0000-000000000012', 'gus@example.com', '{"display_name":"Gus"}'),
  ('00000000-0000-0000-0000-000000000014', 'moe@example.com', '{"display_name":"Moe"}');
insert into private.moderators (user_id) values ('00000000-0000-0000-0000-000000000014');
create temp table t (k text primary key, v uuid);
grant all on t to authenticated;

-- Beto writes to Ana in private ------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
insert into t values ('dm', public.get_or_create_direct('00000000-0000-0000-0000-00000000000a'));
insert into public.messages (conversation_id, sender_id, body)
  select v, '00000000-0000-0000-0000-00000000000b', 'mensaje ' || g from t, generate_series(1, 6) g
  where k = 'dm';
insert into t select 'msg', id from public.messages
  where sender_id = '00000000-0000-0000-0000-00000000000b' and body = 'mensaje 6';

-- Reporting --------------------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect_error(
  $q$select public.report_user('00000000-0000-0000-0000-00000000000a', 'spam')$q$,
  '%self_report%', 'nobody reports themselves');
select pg_temp.expect_error(
  $q$select public.report_user('00000000-0000-0000-0000-00000000000b', 'boring')$q$,
  '%invalid_reason%', 'the reason must be one of the list');
select pg_temp.expect_error(
  $q$select public.report_user('00000000-0000-0000-0000-00000000000e', 'spam', null, (select v from t where k = 'msg'))$q$,
  '%not_found%', 'a message can only be reported against its sender');
insert into t values ('report', public.report_user(
  '00000000-0000-0000-0000-00000000000b', 'harassment', ' Me insulta ', (select v from t where k = 'msg')));
select pg_temp.expect(
  (select jsonb_array_length(evidence) = 5 and comment = 'Me insulta' and priority = 3
          and conversation_id = (select v from t where k = 'dm')
   from public.reports where id = (select v from t where k = 'report')),
  'a message report keeps the last 5 messages of that person as evidence');
select pg_temp.expect(
  (select evidence->4->>'body' from public.reports where id = (select v from t where k = 'report'))
    = 'mensaje 6',
  'the reported message is the last piece of evidence');
select pg_temp.expect(
  public.report_user('00000000-0000-0000-0000-00000000000b', 'harassment', null,
                     (select v from t where k = 'msg')) = (select v from t where k = 'report'),
  'the same open report twice is not duplicated');
select pg_temp.expect(
  (select count(*) = 1 and bool_and(status = 'new') from public.my_reports()),
  'the reporter sees the report and its status');
select pg_temp.expect_error(
  $q$update public.reports set status = 'resolved' where true$q$,
  '%permission denied%', 'reporters cannot change reports');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
insert into t values ('minors', public.report_user('00000000-0000-0000-0000-00000000000b', 'minors'));
select pg_temp.expect(
  (select count(*) from public.reports) = 1,
  'people only see their own reports');

-- Only moderators see the queue -----------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(not public.am_i_moderator(), 'Beto is not a moderator');
select pg_temp.expect_error(
  $q$select * from public.mod_list_reports('new')$q$,
  '%not_moderator%', 'the queue is for moderators only');
select pg_temp.expect_error(
  $q$select public.mod_take_action('00000000-0000-0000-0000-00000000000a', 'ban', 'spam', 'x')$q$,
  '%not_moderator%', 'only moderators act');

select pg_temp.act_as('00000000-0000-0000-0000-000000000014');
select pg_temp.expect(public.am_i_moderator(), 'Moe is a moderator');
select pg_temp.expect(
  (select array_agg(id order by ord) from (
     select id, row_number() over () as ord from public.mod_list_reports('new')) q)
   = array[(select v from t where k = 'minors'), (select v from t where k = 'report')],
  'reports about minors come first');
select pg_temp.expect(
  (select open_reports = 2 from public.mod_list_reports('new') limit 1),
  'the queue counts distinct reporters per person');
select pg_temp.expect(
  (select status = 'in_review' and reporter_name = 'Ana' and jsonb_array_length(evidence) = 5
   from public.mod_get_report((select v from t where k = 'report'))),
  'opening a report shows the evidence and claims it');

-- Mute -------------------------------------------------------------------------------------------
select pg_temp.expect_error(
  $q$select public.mod_take_action('00000000-0000-0000-0000-00000000000b', 'mute', 'harassment', 'Insultos', null, 0)$q$,
  '%invalid_days%', 'a mute needs a length');
select pg_temp.expect_error(
  $q$select public.mod_take_action('00000000-0000-0000-0000-00000000000b', 'warn', 'harassment', '  ')$q$,
  '%note_required%', 'the person must be told why');
insert into t values ('mute', public.mod_take_action(
  '00000000-0000-0000-0000-00000000000b', 'mute', 'harassment', 'Insultaste a otra persona.',
  (select v from t where k = 'report'), 7, null, 'Tercer aviso del mes'));
select pg_temp.expect(
  (select status = 'resolved' and resolution = 'action_taken' from public.mod_get_report((select v from t where k = 'report'))),
  'acting resolves the report');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(
  (select muted_until > now() + interval '6 days' and suspended_until is null
   from public.account_restrictions),
  'the person sees their own restriction');
select pg_temp.expect_error(
  $q$insert into public.messages (conversation_id, sender_id, body) select v, '00000000-0000-0000-0000-00000000000b', 'hola' from t where k = 'dm'$q$,
  '%row-level security%', 'a muted person cannot write in private');
insert into public.messages (conversation_id, sender_id, body)
  values ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 'en el círculo');
select pg_temp.expect(
  exists (select 1 from public.messages where body = 'en el círculo'),
  'circle chats keep working while muted');
select pg_temp.expect_error(
  $q$select public.send_friend_request('00000000-0000-0000-0000-000000000011')$q$,
  '%account_restricted%', 'a muted person cannot send friend requests');
select pg_temp.expect(
  (select count(*) = 1 and bool_and(action = 'mute' and rule = 'harassment' and can_appeal
                                     and note_to_user = 'Insultaste a otra persona.')
   from public.my_moderation_notices()),
  'the person gets a notice with the rule and the reason');
select pg_temp.expect_error(
  $q$select * from public.moderation_actions$q$,
  '%permission denied%', 'internal notes are never readable by users');

-- Appeal -----------------------------------------------------------------------------------------
select pg_temp.expect_error(
  $q$select public.appeal_action((select v from t where k = 'mute'), 'no')$q$,
  '%appeal_length%', 'an appeal explains something');
insert into t values ('appeal', public.appeal_action((select v from t where k = 'mute'),
  'Fue un malentendido, ya lo aclaramos.'));
select pg_temp.expect_error(
  $q$select public.appeal_action((select v from t where k = 'mute'), 'Otra vez lo mismo, por favor.')$q$,
  '%already_appealed%', 'one appeal per action');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect_error(
  $q$select public.appeal_action((select v from t where k = 'mute'), 'Quiero apelar lo de Beto.')$q$,
  '%not_found%', 'only the affected person can appeal');

select pg_temp.act_as('00000000-0000-0000-0000-000000000014');
select pg_temp.expect(
  (select count(*) = 1 from public.mod_list_appeals('pending')),
  'moderators see pending appeals');
select public.mod_decide_appeal((select v from t where k = 'appeal'), true, 'Aclarado.');
select pg_temp.expect_error(
  $q$select public.mod_decide_appeal((select v from t where k = 'appeal'), false)$q$,
  '%already_decided%', 'an appeal is decided once');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
insert into public.messages (conversation_id, sender_id, body)
  select v, '00000000-0000-0000-0000-00000000000b', 'perdón' from t where k = 'dm';
select pg_temp.expect(
  (select appeal_status = 'overturned' and reverted_at is not null and not can_appeal
   from public.my_moderation_notices()),
  'a won appeal lifts the restriction and shows the outcome');

-- Remove content and ban -------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-000000000014');
select public.mod_take_action(
  '00000000-0000-0000-0000-00000000000b', 'remove_content', 'harassment', 'Mensaje ofensivo.',
  (select v from t where k = 'minors'), null, (select v from t where k = 'msg'));
reset role;
select pg_temp.expect(
  (select deleted_at is not null and body is null from public.messages where id = (select v from t where k = 'msg')),
  'removing content deletes the message for everyone');
select pg_temp.act_as('00000000-0000-0000-0000-000000000014');
insert into t values ('ban', public.mod_take_action(
  '00000000-0000-0000-0000-00000000000b', 'ban', 'harassment', 'Reincidencia.'));
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(
  (select suspended_until = 'infinity' from public.account_restrictions),
  'a ban is a permanent suspension');
select pg_temp.expect_error(
  $q$insert into public.messages (conversation_id, sender_id, body) values ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 'hola')$q$,
  '%row-level security%', 'a suspended person cannot write anywhere');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect(
  not exists (select 1 from public.account_restrictions),
  'nobody else sees someone''s restrictions');
select pg_temp.act_as('00000000-0000-0000-0000-000000000014');
select public.mod_revert_action((select v from t where k = 'ban'), 'Error de moderación');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(
  (select suspended_until is null from public.account_restrictions),
  'reverting an action lifts its restriction');

-- Audit log --------------------------------------------------------------------------------------
reset role;
select pg_temp.expect(
  (select count(*) from private.moderation_audit
    where event in ('report_viewed', 'action_mute', 'appeal_created', 'appeal_overturned',
                    'action_remove_content', 'action_ban', 'action_reverted')) >= 7,
  'every moderation step is in the audit log');
select pg_temp.expect(
  not has_table_privilege('authenticated', 'private.moderation_audit', 'select'),
  'clients cannot read the audit log');

-- Spam filters -----------------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-000000000012');
update public.privacy_settings set message_policy = 'everyone'
  where user_id = '00000000-0000-0000-0000-000000000012';
select pg_temp.act_as('00000000-0000-0000-0000-000000000011');
insert into t values ('req', public.get_or_create_direct('00000000-0000-0000-0000-000000000012'));
select pg_temp.expect_error(
  $q$insert into public.messages (conversation_id, sender_id, body) select v, '00000000-0000-0000-0000-000000000011', 'Gana dinero en www.ejemplo.com' from t where k = 'req'$q$,
  '%links_not_allowed%', 'a message request cannot carry links');
insert into public.messages (conversation_id, sender_id, body)
  select v, '00000000-0000-0000-0000-000000000011', 'Hola, nos vimos ayer' from t where k = 'req';
select pg_temp.expect(
  exists (select 1 from public.messages where body = 'Hola, nos vimos ayer'),
  'a plain request still goes through');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect_error(
  $q$insert into public.messages (conversation_id, sender_id, body) select '20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 'r' || g from generate_series(1, 25) g$q$,
  '%slow_down%', 'more than 20 messages in 30 seconds is a burst');

-- Birth year is private --------------------------------------------------------------------------
insert into public.profile_private (user_id, birth_year)
  values ('00000000-0000-0000-0000-00000000000a', 1990);
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(
  not exists (select 1 from public.profile_private),
  'circle mates cannot read someone''s birth year');
reset role;
select pg_temp.expect(
  not exists (select 1 from information_schema.columns
              where table_schema = 'public' and table_name = 'profiles' and column_name = 'birth_year'),
  'profiles no longer carries the birth year');
select pg_temp.expect(
  not has_function_privilege('anon', 'public.report_user(uuid, text, text, uuid, boolean)', 'execute'),
  'anonymous clients cannot report');

rollback;
