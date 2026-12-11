-- Telemetry: events, consent, errors, flags, admin metrics, deleting my analytics.
-- Fixtures: Ana (a), Beto (b), Eva (e). Ana is made an admin here.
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
insert into public.feature_flags (key, description, enabled, rollout, variants) values
  ('new_map', 'Mapa nuevo', true, 100, '{control,b}'),
  ('off_flag', 'Apagado', false, 100, '{}'),
  ('nobody', 'Nadie', true, 0, '{}');

-- Beto tracks events.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(public.track_events(
  '[{"name":"app_opened","props":{"cold":true}},
    {"name":"message_sent","props":{"kind":"text","chat_kind":"circle","body":"hola secreta"}},
    {"name":"made_up_event","props":{}},
    {"name":"setting_changed","props":{"setting":"theme","value":"una cadena demasiado larga para guardarse aquí entera"}}]'::jsonb,
  '2.4.0', 'abc123', 'android') = 3, 'only catalogued events are stored');
reset role;
select pg_temp.expect(
  (select props from public.app_events where name = 'message_sent') = '{"kind":"text","chat_kind":"circle"}'::jsonb,
  'properties outside the catalog (like message text) are dropped');
select pg_temp.expect(
  (select props from public.app_events where name = 'setting_changed') = '{"setting":"theme"}'::jsonb,
  'long string values are dropped');
select pg_temp.expect(exists (select 1 from private.active_days
  where user_id = '00000000-0000-0000-0000-00000000000b'), 'tracking marks the day as active');

-- Nobody reads events from the API.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect_error('select * from public.app_events', '%permission denied%',
  'events are not readable from the API');
select pg_temp.expect_error('select * from public.client_errors', '%permission denied%',
  'errors are not readable from the API');

-- Consent off: nothing stored.
update public.privacy_settings set analytics_enabled = false
  where user_id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.expect(public.track_events('[{"name":"app_opened"}]'::jsonb) = 0,
  'with analytics off nothing is stored');
update public.privacy_settings set analytics_enabled = true
  where user_id = '00000000-0000-0000-0000-00000000000b';
reset role;

-- Minors: analytics switched off as soon as the year is set.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
insert into public.profile_private (user_id, birth_year)
  values ('00000000-0000-0000-0000-00000000000e', extract(year from now())::int - 14);
select pg_temp.expect(not (select analytics_enabled from public.privacy_settings
  where user_id = '00000000-0000-0000-0000-00000000000e'), 'minors get analytics off');
update public.privacy_settings set analytics_enabled = true
  where user_id = '00000000-0000-0000-0000-00000000000e';
select pg_temp.expect(public.track_events('[{"name":"app_opened"}]'::jsonb) = 0,
  'a minor is never tracked, even if the switch is turned on');
reset role;

-- Errors, signed in and not, scrubbed and grouped.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(public.report_errors(
  '[{"fingerprint":"abc123def","name":"TypeError","message":"bad thing for ana@example.com token eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.abc phone +1 809 555 1234","stack":"at x (index.bundle:1:2)","source":"global","fatal":true},
    {"fingerprint":"NOT valid!","name":"X","message":"y"}]'::jsonb,
  '2.4.0', 'abc123', 'android', '14') = 1, 'errors with a bad fingerprint are dropped');
reset role;
select pg_temp.expect(
  (select message from public.client_errors where fingerprint = 'abc123def')
    not like '%ana@example.com%'
  and (select message from public.client_errors where fingerprint = 'abc123def') not like '%eyJ%'
  and (select message from public.client_errors where fingerprint = 'abc123def') not like '%555%',
  'emails, tokens and phone numbers are scrubbed from error text');
select set_config('role', 'anon', true), set_config('request.jwt.claim.sub', '', true);
select pg_temp.expect(public.report_errors(
  '[{"fingerprint":"abc123def","name":"TypeError","message":"again","source":"boundary"}]'::jsonb)
  = 1, 'errors can be reported before signing in');
reset role;
select pg_temp.expect((select events from private.error_groups where fingerprint = 'abc123def') = 2,
  'errors are grouped by fingerprint');
select pg_temp.expect((select user_id from public.client_errors where message = 'again') is null,
  'anonymous errors carry no person');

-- Crash reports off.
update public.privacy_settings set crash_reports_enabled = false
  where user_id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect(public.report_errors(
  '[{"fingerprint":"zzz999zzz","name":"E","message":"m"}]'::jsonb) = 0,
  'with crash reports off nothing is stored');
reset role;

-- Regression: a resolved issue reopens in a new release.
update private.error_groups set status = 'resolved', alerted_at = now()
  where fingerprint = 'abc123def';
insert into public.client_errors (fingerprint, name, message, source, release, occurred_at)
  values ('abc123def', 'TypeError', 'back', 'global', 'def456', now());
select pg_temp.expect((select status from private.error_groups where fingerprint = 'abc123def') = 'open'
  and (select alerted_at from private.error_groups where fingerprint = 'abc123def') is null,
  'a resolved error that returns in a new release reopens and alerts again');

-- Alerts and the digest run without pg_net (no-op) and mark the issue as alerted.
select private.check_alerts();
select pg_temp.expect((select alerted_at from private.error_groups where fingerprint = 'abc123def') is not null,
  'check_alerts marks new issues as alerted');
select private.daily_digest();
select pg_temp.expect(exists (select 1 from private.metrics_daily), 'the digest rolls up yesterday');

-- Flags.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select enabled from public.my_flags() where key = 'new_map')
  and (select variant from public.my_flags() where key = 'new_map') in ('control', 'b'),
  'an enabled experiment gives a variant');
select pg_temp.expect(not (select enabled from public.my_flags() where key = 'off_flag')
  and not (select enabled from public.my_flags() where key = 'nobody'),
  'disabled flags and a 0 % rollout are off');
select pg_temp.expect((select variant from public.my_flags() where key = 'new_map')
  = (select variant from public.my_flags() where key = 'new_map'), 'the variant is stable');
select pg_temp.expect_error('select public.admin_metrics(30)', '%not_admin%',
  'only admins see the dashboard');
select pg_temp.expect_error($$select public.admin_set_flag('new_map', false)$$, '%not_admin%',
  'only admins change flags');
select pg_temp.expect_error('update public.feature_flags set enabled = false', '%permission denied%',
  'flags cannot be written from the API');
reset role;

-- Admin dashboard.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect(public.am_i_admin(), 'Ana is an admin');
select pg_temp.expect((public.admin_metrics(30)->'totals'->>'users')::int >= 3,
  'the dashboard counts users');
select pg_temp.expect(jsonb_array_length(public.admin_metrics(30)->'daily') = 30,
  'the dashboard has one row per day');
select pg_temp.expect(jsonb_array_length(public.admin_metrics(30)->'funnel') = 6,
  'the funnel has six steps');
select pg_temp.expect(jsonb_array_length(public.admin_metrics(30)->'issues') >= 1,
  'open issues are listed');
select public.admin_set_flag('new_map', false, 50);
select public.admin_set_issue('abc123def', 'ignored');
reset role;
select pg_temp.expect(not (select enabled from public.feature_flags where key = 'new_map'),
  'an admin can switch a flag off');
select pg_temp.expect((select status from private.error_groups where fingerprint = 'abc123def')
  = 'ignored', 'an admin can ignore an issue');

-- Delete my analytics.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.delete_my_analytics();
reset role;
select pg_temp.expect(
  not exists (select 1 from public.app_events where user_id = '00000000-0000-0000-0000-00000000000b')
  and not exists (select 1 from public.client_errors where user_id = '00000000-0000-0000-0000-00000000000b')
  and not exists (select 1 from private.active_days where user_id = '00000000-0000-0000-0000-00000000000b'),
  'deleting my analytics removes my events, errors and active days');

-- Anonymous clients cannot track.
select set_config('role', 'anon', true), set_config('request.jwt.claim.sub', '', true);
select pg_temp.expect_error($$select public.track_events('[{"name":"app_opened"}]'::jsonb)$$,
  '%permission denied%', 'anonymous clients cannot track events');
reset role;
rollback;
