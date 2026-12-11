-- Support tickets: creation (app and web), device whitelist, SLA, replies, staff queue,
-- e-mail hook, privacy and housekeeping.
-- Ana (a) and Beto (b) are people; Moe (…14) is a moderator, so support staff.
create function pg_temp.act_as(u uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claim.sub', u::text, true);
end;
$$;
create function pg_temp.as_anon() returns void language plpgsql as $$
begin
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claim.sub', '', true);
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
grant all on t to authenticated, anon;

-- Ana writes from the app ------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
insert into t select 'ana', id from public.create_support_ticket(
  'map', 'Beto no aparece en el mapa desde ayer', 'always', null,
  '{"app_version":"2.4.0","platform":"Android","os_version":"14","lat":4.6,"message":"x",
    "permissions":{"location":"granted","background":"denied"}}'::jsonb);
select pg_temp.expect((select count(*) = 1 from public.support_tickets), 'Ana sees her ticket');
select pg_temp.expect(
  (select priority = 'high' and status = 'open' and channel = 'app'
          and first_response_due between now() + interval '23 hours' and now() + interval '25 hours'
   from public.support_tickets),
  'map problems are high priority with a 24 h first-response target');
select pg_temp.expect(
  (select device ? 'app_version' and not device ? 'lat' and not device ? 'message'
          and device->'permissions'->>'background' = 'denied'
   from public.support_tickets),
  'only whitelisted device details are kept');
select pg_temp.expect(
  (select count(*) = 1 from public.support_messages where author = 'user'),
  'the description is the first message');
select pg_temp.expect((select number >= 1001 from public.support_tickets), 'tickets get a number');

select pg_temp.expect_error(
  $$select public.create_support_ticket('map', 'corto')$$, '%invalid_message%',
  'too short is rejected');
select pg_temp.expect_error(
  $$select public.create_support_ticket('bugs', 'Una descripción suficiente')$$,
  '%invalid_category%', 'unknown categories are rejected');
select pg_temp.expect_error(
  $$select public.create_support_ticket('other', 'Una descripción suficiente', null, 'no-es-correo')$$,
  '%invalid_email%', 'a bad e-mail is rejected');
select public.create_support_ticket('idea', 'Me gustaría un modo oscuro en el mapa');
select pg_temp.expect(
  (select priority = 'low' and resolution_due is null from public.support_tickets
   where category = 'idea'),
  'ideas are low priority without a resolution target');

-- Beto cannot see Ana's tickets ------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select count(*) = 0 from public.support_tickets), 'Beto sees none of them');
select pg_temp.expect((select count(*) = 0 from public.support_messages), 'nor their messages');
select pg_temp.expect_error(
  format('select public.add_support_message(%L, %L)', (select v from t where k = 'ana'), 'Hola'),
  '%not_found%', 'Beto cannot reply to Ana''s ticket');
select pg_temp.expect_error($$select * from public.staff_support_queue()$$, '%not_staff%',
  'the queue is for staff only');
select pg_temp.expect_error(
  $$insert into public.support_tickets (channel, category, priority, subject, contact_email,
      first_response_due) values ('app', 'map', 'urgent', 'x', 'a@b.co', now())$$,
  '%permission denied%', 'tickets cannot be written directly');

-- Anonymous, from the public page ----------------------------------------------------------------
select pg_temp.as_anon();
select pg_temp.expect_error(
  $$select public.create_support_ticket('account', 'No puedo entrar a mi cuenta')$$,
  '%email_required%', 'anonymous tickets need an e-mail');
select pg_temp.expect_error(
  $$select public.create_support_ticket('account', 'No puedo entrar a mi cuenta', null,
      'gus@example.com', '{}', 'app')$$,
  '%email_required%', 'anonymous tickets only come from the web');
insert into t select 'web', id from public.create_support_ticket(
  'account', 'No puedo entrar a mi cuenta', null, 'Gus@Example.com', '{"user_agent":"Firefox"}',
  'web');
reset role;
select pg_temp.expect(
  (select contact_email = 'gus@example.com' and user_id is null and channel = 'web'
   from public.support_tickets where id = (select v from t where k = 'web')),
  'the web ticket keeps the e-mail, lower-cased');
select pg_temp.expect(
  (select confirmation_sent_at is null from public.support_tickets
   where id = (select v from t where k = 'ana')),
  'without Brevo configured no e-mail is sent');

-- Staff answers ----------------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-000000000014');
select pg_temp.expect(
  (select count(*) = 3 from public.staff_support_queue('active')),
  'staff see the active tickets, the web one and the idea included');
select pg_temp.expect(
  (select count(*) = 0 from public.staff_support_queue('done')), 'none is done yet');
select pg_temp.expect(
  (select (info->>'email') = 'ana@example.com' and jsonb_array_length(messages) = 1
   from public.staff_get_ticket((select v from t where k = 'ana'))),
  'staff open a ticket with its e-mail and messages');
select public.add_support_message((select v from t where k = 'ana'), 'Gracias, ¿Beto tiene la ubicación activa?');
select pg_temp.expect(
  (select status = 'waiting' and first_response_at is not null
   from public.staff_support_queue('all') where id = (select v from t where k = 'ana')),
  'the first staff reply records the first response and waits for the person');
select public.staff_update_ticket((select v from t where k = 'web'), null, 'urgent');
select pg_temp.expect(
  (select priority = 'urgent' and first_response_due < now() + interval '5 hours'
   from public.staff_support_queue('all') where id = (select v from t where k = 'web')),
  'raising the priority moves the due date');
select pg_temp.expect_error(
  format('select public.staff_update_ticket(%L, %L)', (select v from t where k = 'web'), 'lost'),
  '%invalid_state%', 'unknown states are rejected');
select pg_temp.expect(
  (select (s->>'tickets')::int = 3 and (s->>'open')::int = 3
   from public.staff_support_stats(30) s),
  'the SLA report counts tickets');

-- Ana answers and solves -------------------------------------------------------------------------
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.add_support_message((select v from t where k = 'ana'), 'Sí, ya lo revisó y funciona');
select pg_temp.expect(
  (select status = 'open' from public.support_tickets where id = (select v from t where k = 'ana')),
  'the person''s reply puts it back in the queue');
select pg_temp.expect(
  (select count(*) = 3 from public.support_messages where ticket_id = (select v from t where k = 'ana')),
  'Ana sees the whole thread');
select public.resolve_my_ticket((select v from t where k = 'ana'));
select pg_temp.expect(
  (select status = 'resolved' and resolved_at is not null from public.support_tickets
   where id = (select v from t where k = 'ana')),
  'Ana marks it solved');

-- Housekeeping and limits ------------------------------------------------------------------------
reset role;
update public.support_tickets set resolved_at = now() - interval '8 days'
  where id = (select v from t where k = 'ana');
select private.purge_support();
select pg_temp.expect(
  (select status = 'closed' from public.support_tickets where id = (select v from t where k = 'ana')),
  'resolved tickets close after 7 days');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select pg_temp.expect_error(
  format('select public.add_support_message(%L, %L)', (select v from t where k = 'ana'), 'Otra cosa'),
  '%ticket_closed%', 'closed tickets take no replies');
reset role;
update public.support_tickets set closed_at = now() - interval '13 months'
  where id = (select v from t where k = 'ana');
select private.purge_support();
select pg_temp.expect(
  (select count(*) = 0 from public.support_tickets where id = (select v from t where k = 'ana')),
  'closed tickets are deleted after a year');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select public.create_support_ticket('chat', 'Mensaje de prueba número uno') from generate_series(1, 5);
select pg_temp.expect_error(
  $$select public.create_support_ticket('chat', 'Mensaje de prueba número seis')$$,
  '%rate_limited%', 'five tickets a day per person');

reset role;
delete from auth.users where id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.expect(
  (select count(*) = 0 from public.support_tickets where subject like 'Mensaje de prueba%'),
  'deleting the account deletes its tickets');
select pg_temp.expect(
  not has_function_privilege('anon', 'public.staff_support_queue(text)', 'execute')
  and not has_function_privilege('anon', 'public.add_support_message(uuid, text)', 'execute'),
  'anonymous clients only create tickets');
rollback;
