-- Support tickets with SLA, replies, confirmation e-mails and the staff queue (docs/SOPORTE.md).
--
-- * public.create_support_ticket(): from the app (signed in) or from the public help page
--   (anonymous, with a contact e-mail). Device details are kept only from a fixed list of keys:
--   never location, messages, names or codes.
-- * Priority comes from the category and sets the SLA due dates. Staff (the moderators) can
--   raise or lower it, which moves the due dates.
-- * Replies live in public.support_messages. The person sees their own tickets and replies
--   (RLS); staff use the staff_* RPCs.
-- * E-mails (confirmation, staff reply) go through Brevo's API with pg_net. The API key and
--   sender live only in private.ops_config in production, never in the repository. Without
--   them nothing is sent and the app still shows everything.
-- * Retention: closed tickets are deleted after 1 year; resolved tickets close after 7 days.

-- ---------------------------------------------------------------------------------------------
-- 1. Tables
-- ---------------------------------------------------------------------------------------------
create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity (start with 1001) unique,
  user_id uuid references public.profiles on delete cascade,
  channel text not null check (channel in ('app', 'web')),
  category text not null
    check (category in ('map', 'chat', 'notifications', 'account', 'idea', 'other')),
  priority text not null check (priority in ('urgent', 'high', 'normal', 'low')),
  status text not null default 'open' check (status in ('open', 'waiting', 'resolved', 'closed')),
  subject text not null,
  frequency text check (frequency in ('always', 'sometimes', 'once')),
  contact_email text check (contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
                            and char_length(contact_email) <= 254),
  device jsonb not null default '{}'::jsonb,
  first_response_due timestamptz not null,
  resolution_due timestamptz,
  first_response_at timestamptz,
  resolved_at timestamptz,
  closed_at timestamptz,
  confirmation_sent_at timestamptz,
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  check (user_id is not null or contact_email is not null)
);
create index support_tickets_user_idx on public.support_tickets (user_id, created_at desc);
create index support_tickets_status_idx on public.support_tickets (status, first_response_due);
alter table public.support_tickets enable row level security;
create policy "own tickets" on public.support_tickets for select to authenticated
  using (user_id = (select auth.uid()));

create table public.support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets on delete cascade,
  author text not null check (author in ('user', 'staff')),
  author_id uuid references public.profiles on delete set null,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index support_messages_ticket_idx on public.support_messages (ticket_id, created_at);
create index support_messages_author_idx on public.support_messages (author_id);
alter table public.support_messages enable row level security;
create policy "messages of own tickets" on public.support_messages for select to authenticated
  using (exists (select 1 from public.support_tickets t
                 where t.id = ticket_id and t.user_id = (select auth.uid())));

revoke all on public.support_tickets, public.support_messages from anon, authenticated;
grant select on public.support_tickets, public.support_messages to authenticated;

create table private.support_log (
  user_id uuid,
  sent_at timestamptz not null default now()
);
create index support_log_idx on private.support_log (user_id, sent_at);

-- ---------------------------------------------------------------------------------------------
-- 2. Rules
-- ---------------------------------------------------------------------------------------------
create function private.support_priority(category text) returns text
language sql immutable set search_path = '' as $$
  select case category
    when 'map' then 'high'
    when 'account' then 'high'
    when 'idea' then 'low'
    else 'normal' end;
$$;

-- SLA targets in hours: first reply and resolution (docs/SOPORTE.md).
create function private.support_first_hours(priority text) returns integer
language sql immutable set search_path = '' as $$
  select case priority when 'urgent' then 4 when 'high' then 24 when 'normal' then 48 else 168 end;
$$;
create function private.support_resolution_hours(priority text) returns integer
language sql immutable set search_path = '' as $$
  select case priority when 'urgent' then 24 when 'high' then 72 when 'normal' then 168 end;
$$;

-- Only these device details are stored, as short scalars (permissions: id -> state).
create function private.clean_device(raw jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(k, v), '{}'::jsonb)
  from (
    select k,
      case when k = 'permissions' then
        (select coalesce(jsonb_object_agg(left(pk, 30), left(pv #>> '{}', 20)), '{}'::jsonb)
         from (select * from jsonb_each(case when jsonb_typeof(v) = 'object' then v
                                             else '{}'::jsonb end) limit 12) p(pk, pv)
         where jsonb_typeof(pv) = 'string')
      when jsonb_typeof(v) = 'string' then to_jsonb(left(v #>> '{}', case when k = 'user_agent'
                                                                         then 200 else 80 end))
      else v end as v
    from jsonb_each(case when jsonb_typeof(raw) = 'object' then raw else '{}'::jsonb end) e(k, v)
    where k in ('app_version', 'release', 'build', 'runtime', 'channel', 'update_id', 'platform',
                'os_version', 'device', 'online', 'permissions', 'paused', 'sharing_mode',
                'queued', 'last_upload', 'locale', 'user_agent')
      and jsonb_typeof(v) in ('string', 'number', 'boolean', 'object')
  ) x;
$$;

create function private.is_support_staff(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_moderator(u);
$$;
revoke all on function private.is_support_staff(uuid) from public;

create function private.require_support_staff() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := private.require_uid();
begin
  if not private.is_support_staff(uid) then
    raise exception 'not_staff' using errcode = '42501';
  end if;
  return uid;
end;
$$;
revoke all on function private.require_support_staff() from public;

-- ---------------------------------------------------------------------------------------------
-- 3. E-mail (Brevo through pg_net) and team alerts
-- ---------------------------------------------------------------------------------------------
-- private.ops_config keys: brevo_api_key, support_from_email, support_from_name.
create table if not exists private.ops_config (
  key text primary key,
  value text not null
);

create function private.send_email(to_email text, subject text, body text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  api_key text := (select value from private.ops_config where key = 'brevo_api_key');
  from_email text := (select value from private.ops_config where key = 'support_from_email');
  from_name text := coalesce((select value from private.ops_config where key = 'support_from_name'),
                             'Presence');
begin
  if api_key is null or from_email is null or to_email is null
     or to_regnamespace('net') is null then
    return false;
  end if;
  execute 'select net.http_post(url := $1, body := $2::jsonb, headers := $3::jsonb)'
    using 'https://api.brevo.com/v3/smtp/email',
          jsonb_build_object(
            'sender', jsonb_build_object('name', from_name, 'email', from_email),
            'to', jsonb_build_array(jsonb_build_object('email', to_email)),
            'subject', left(subject, 150),
            'textContent', body),
          jsonb_build_object('api-key', api_key, 'Content-Type', 'application/json',
                             'Accept', 'application/json');
  return true;
end;
$$;
revoke all on function private.send_email(text, text, text) from public;

-- Uses the telemetry alert helper when it exists (migration 20261215000000).
create function private.support_alert(title text, body text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if to_regprocedure('private.notify_ops(text,text,integer,text)') is not null then
    execute 'select private.notify_ops($1, $2, 3, $3)' using title, body, 'incoming_envelope';
  end if;
end;
$$;
revoke all on function private.support_alert(text, text) from public;

create function private.ticket_email(t public.support_tickets) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(t.contact_email, (select u.email from auth.users u where u.id = t.user_id));
$$;
revoke all on function private.ticket_email(public.support_tickets) from public;

create function private.hours_text(h integer) returns text
language sql immutable set search_path = '' as $$
  select case when h < 48 then h || ' horas' else (h / 24) || ' días' end;
$$;


-- After a new ticket: confirmation e-mail to the person and an alert to the team.
create function private.after_ticket_run(t public.support_tickets) returns void
language plpgsql security definer set search_path = '' as $$
declare first_message text;
begin
  select m.body into first_message from public.support_messages m
    where m.ticket_id = t.id order by m.created_at limit 1;
  if private.send_email(
       private.ticket_email(t),
       'Recibimos tu consulta #' || t.number,
       'Hola:' || E'\n\n' ||
       'Recibimos tu consulta #' || t.number || ' y ya está en nuestra lista.' || E'\n' ||
       'Te respondemos en menos de ' ||
         private.hours_text(private.support_first_hours(t.priority)) || '.' || E'\n\n' ||
       case when t.user_id is not null
            then 'Verás la respuesta en la app: Ajustes › Acerca de Presence › Mis consultas.'
            else 'Te responderemos a este correo.' end || E'\n\n' ||
       'Lo que nos contaste:' || E'\n' || left(coalesce(first_message, t.subject), 600) ||
       E'\n\n' || '— Equipo de Presence' || E'\n' ||
       'Este correo es automático.') then
    update public.support_tickets set confirmation_sent_at = now() where id = t.id;
  end if;
  perform private.support_alert('Consulta #' || t.number || ' · ' || t.priority, t.subject);
end;
$$;
revoke all on function private.after_ticket_run(public.support_tickets) from public;

-- ---------------------------------------------------------------------------------------------
-- 4. Person RPCs
-- ---------------------------------------------------------------------------------------------
create function public.create_support_ticket(
  category text,
  message text,
  frequency text default null,
  contact_email text default null,
  device jsonb default '{}'::jsonb,
  channel text default 'app'
) returns table (id uuid, number bigint, first_response_due timestamptz)
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  body text := btrim(coalesce(message, ''));
  email text := nullif(lower(btrim(coalesce(create_support_ticket.contact_email, ''))), '');
  prio text;
  t public.support_tickets;
begin
  if create_support_ticket.category not in ('map', 'chat', 'notifications', 'account', 'idea', 'other') then
    raise exception 'invalid_category' using errcode = '22023';
  end if;
  if char_length(body) < 10 or char_length(body) > 2000 then
    raise exception 'invalid_message' using errcode = '22023';
  end if;
  if create_support_ticket.frequency is not null
     and create_support_ticket.frequency not in ('always', 'sometimes', 'once') then
    raise exception 'invalid_frequency' using errcode = '22023';
  end if;
  if email is not null and (email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(email) > 254) then
    raise exception 'invalid_email' using errcode = '22023';
  end if;
  if uid is null then
    -- Anonymous: only from the public help page, with an e-mail to answer to.
    if create_support_ticket.channel <> 'web' or email is null then
      raise exception 'email_required' using errcode = '22023';
    end if;
    if (select count(*) from private.support_log
        where user_id is null and sent_at > now() - interval '1 hour') >= 30 then
      raise exception 'rate_limited' using errcode = '53400';
    end if;
  else
    if (select count(*) from private.support_log
        where user_id = uid and sent_at > now() - interval '1 day') >= 5 then
      raise exception 'rate_limited' using errcode = '53400';
    end if;
  end if;
  insert into private.support_log (user_id) values (uid);

  prio := private.support_priority(create_support_ticket.category);
  insert into public.support_tickets
    (user_id, channel, category, priority, subject, frequency, contact_email, device,
     first_response_due, resolution_due)
  values (uid,
    case when create_support_ticket.channel = 'web' then 'web' else 'app' end,
    create_support_ticket.category, prio,
    left(regexp_replace(body, '\s+', ' ', 'g'), 80),
    create_support_ticket.frequency, email,
    private.clean_device(create_support_ticket.device),
    now() + make_interval(hours => private.support_first_hours(prio)),
    now() + make_interval(hours => private.support_resolution_hours(prio)))
  returning * into t;
  insert into public.support_messages (ticket_id, author, author_id, body)
    values (t.id, 'user', uid, body);
  perform private.after_ticket_run(t);
  return query select t.id, t.number, t.first_response_due;
end;
$$;


-- A reply from the person (own ticket) or from staff. A person's reply reopens a resolved
-- ticket; staff's first reply records the first response time.
create function public.add_support_message(ticket uuid, body text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
  t public.support_tickets;
  text_body text := btrim(coalesce(add_support_message.body, ''));
  staff boolean;
  new_id uuid;
begin
  if char_length(text_body) < 1 or char_length(text_body) > 4000 then
    raise exception 'invalid_message' using errcode = '22023';
  end if;
  select * into t from public.support_tickets where id = add_support_message.ticket for update;
  if not found then
    raise exception 'not_found' using errcode = '42501';
  end if;
  staff := private.is_support_staff(uid);
  if t.user_id is distinct from uid and not staff then
    raise exception 'not_found' using errcode = '42501';
  end if;
  if t.status = 'closed' then
    raise exception 'ticket_closed' using errcode = '22023';
  end if;
  -- Staff replying to their own ticket count as the person.
  if t.user_id = uid then
    staff := false;
  end if;
  if not staff then
    if (select count(*) from public.support_messages m
        where m.ticket_id = t.id and m.created_at > now() - interval '1 hour') >= 20 then
      raise exception 'rate_limited' using errcode = '53400';
    end if;
  end if;

  insert into public.support_messages (ticket_id, author, author_id, body)
    values (t.id, case when staff then 'staff' else 'user' end, uid, text_body)
    returning id into new_id;

  if staff then
    update public.support_tickets s
      set first_response_at = coalesce(s.first_response_at, now()),
          status = case when s.status = 'open' then 'waiting' else s.status end,
          last_activity_at = now()
      where s.id = t.id;
    perform private.send_email(
      private.ticket_email(t),
      'Respuesta a tu consulta #' || t.number,
      'Hola:' || E'\n\n' || 'Te respondimos:' || E'\n\n' || left(text_body, 2000) || E'\n\n' ||
      case when t.user_id is not null
           then 'Para contestar, abre la app: Ajustes › Acerca de Presence › Mis consultas.'
           else 'Para contestar, escríbenos de nuevo desde la página de ayuda e indica el número #'
                || t.number || '.' end ||
      E'\n\n' || '— Equipo de Presence');
  else
    update public.support_tickets s
      set status = case when s.status in ('waiting', 'resolved') then 'open' else s.status end,
          resolved_at = case when s.status = 'resolved' then null else s.resolved_at end,
          last_activity_at = now()
      where s.id = t.id;
  end if;
  return new_id;
end;
$$;

-- The person marks their ticket as solved.
create function public.resolve_my_ticket(ticket uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_uid();
begin
  update public.support_tickets s
    set status = 'resolved', resolved_at = now(), last_activity_at = now()
    where s.id = resolve_my_ticket.ticket and s.user_id = uid and s.status in ('open', 'waiting');
  if not found then
    raise exception 'not_found' using errcode = '42501';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 5. Staff RPCs
-- ---------------------------------------------------------------------------------------------
create function private.sla_state(t public.support_tickets) returns text
language sql stable set search_path = '' as $$
  select case
    when t.status in ('resolved', 'closed') then 'done'
    when t.first_response_at is null and now() > t.first_response_due then 'breached'
    when t.first_response_at is null
         and now() > t.first_response_due - (t.first_response_due - t.created_at) / 4 then 'soon'
    when t.resolution_due is not null and now() > t.resolution_due then 'breached'
    else 'ok' end;
$$;

-- The queue: breached first, then by due date.
create function public.staff_support_queue(state text default 'active')
returns table (
  id uuid, number bigint, category text, priority text, status text, subject text,
  channel text, created_at timestamptz, first_response_due timestamptz,
  first_response_at timestamptz, last_activity_at timestamptz, sla text, messages integer,
  last_author text, name text
)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_support_staff();
  return query
  select t.id, t.number, t.category, t.priority, t.status, t.subject, t.channel, t.created_at,
    t.first_response_due, t.first_response_at, t.last_activity_at, private.sla_state(t),
    (select count(*)::int from public.support_messages m where m.ticket_id = t.id),
    (select m.author from public.support_messages m where m.ticket_id = t.id
      order by m.created_at desc limit 1),
    coalesce(p.display_name, 'Sin cuenta')
  from public.support_tickets t
  left join public.profiles p on p.id = t.user_id
  where case coalesce(state, 'active')
          when 'active' then t.status in ('open', 'waiting')
          when 'open' then t.status = 'open'
          when 'done' then t.status in ('resolved', 'closed')
          else true end
  order by (private.sla_state(t) = 'breached') desc,
    case t.priority when 'urgent' then 0 when 'high' then 1 when 'normal' then 2 else 3 end,
    t.first_response_due
  limit 200;
end;
$$;

create function public.staff_get_ticket(ticket uuid)
returns table (info jsonb, messages jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_support_staff();
  return query
  select to_jsonb(t) || jsonb_build_object(
      'sla', private.sla_state(t),
      'name', (select p.display_name from public.profiles p where p.id = t.user_id),
      'email', private.ticket_email(t)),
    coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'author', m.author, 'body', m.body,
                                                  'created_at', m.created_at) order by m.created_at)
              from public.support_messages m where m.ticket_id = t.id), '[]'::jsonb)
  from public.support_tickets t
  where t.id = staff_get_ticket.ticket;
end;
$$;

create function public.staff_update_ticket(ticket uuid, state text default null,
                                           new_priority text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare t public.support_tickets;
begin
  perform private.require_support_staff();
  if state is not null and state not in ('open', 'waiting', 'resolved', 'closed') then
    raise exception 'invalid_state' using errcode = '22023';
  end if;
  if new_priority is not null and new_priority not in ('urgent', 'high', 'normal', 'low') then
    raise exception 'invalid_priority' using errcode = '22023';
  end if;
  select * into t from public.support_tickets where id = staff_update_ticket.ticket for update;
  if not found then
    raise exception 'not_found' using errcode = '42501';
  end if;
  update public.support_tickets s set
    status = coalesce(state, s.status),
    resolved_at = case when coalesce(state, s.status) = 'resolved' then coalesce(s.resolved_at, now())
                       when coalesce(state, s.status) in ('open', 'waiting') then null
                       else s.resolved_at end,
    closed_at = case when coalesce(state, s.status) = 'closed' then now() else null end,
    priority = coalesce(new_priority, s.priority),
    -- A new priority moves the targets, counted from when the ticket arrived.
    first_response_due = case when new_priority is null then s.first_response_due
      else s.created_at + make_interval(hours => private.support_first_hours(new_priority)) end,
    resolution_due = case when new_priority is null then s.resolution_due
      else s.created_at + make_interval(hours => private.support_resolution_hours(new_priority)) end,
    last_activity_at = now()
  where s.id = t.id;
end;
$$;

-- SLA report for the last n days: volume, median times and share within target.
create function public.staff_support_stats(days integer default 30) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n integer := least(greatest(coalesce(days, 30), 7), 365);
begin
  perform private.require_support_staff();
  return (
    select jsonb_build_object(
      'days', n,
      'tickets', count(*),
      'open', count(*) filter (where t.status in ('open', 'waiting')),
      'breached', count(*) filter (where private.sla_state(t) = 'breached'),
      'median_first_response_h', round((percentile_cont(0.5) within group (
          order by extract(epoch from t.first_response_at - t.created_at) / 3600)
        filter (where t.first_response_at is not null))::numeric, 1),
      'median_resolution_h', round((percentile_cont(0.5) within group (
          order by extract(epoch from t.resolved_at - t.created_at) / 3600)
        filter (where t.resolved_at is not null))::numeric, 1),
      'first_response_within_sla', round(100.0 * count(*) filter (
          where t.first_response_at is not null and t.first_response_at <= t.first_response_due)
        / nullif(count(*) filter (where t.first_response_at is not null
                                   or now() > t.first_response_due), 0), 1),
      'by_category', (select coalesce(jsonb_object_agg(c, k), '{}'::jsonb) from (
          select x.category as c, count(*) as k from public.support_tickets x
          where x.created_at > now() - make_interval(days => n) group by 1) z)
    )
    from public.support_tickets t
    where t.created_at > now() - make_interval(days => n)
  );
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 6. Housekeeping
-- ---------------------------------------------------------------------------------------------
create function private.purge_support() returns void
language sql security definer set search_path = '' as $$
  update public.support_tickets set status = 'closed', closed_at = now()
    where status = 'resolved' and resolved_at < now() - interval '7 days';
  delete from public.support_tickets
    where status = 'closed' and closed_at < now() - interval '1 year';
  delete from private.support_log where sent_at < now() - interval '2 days';
$$;
revoke all on function private.purge_support() from public;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('presence-support', '23 4 * * *', 'select private.purge_support()');
  end if;
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_net with schema extensions;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 7. Grants
-- ---------------------------------------------------------------------------------------------
do $$
declare f text;
begin
  foreach f in array array[
    'public.add_support_message(uuid, text)',
    'public.resolve_my_ticket(uuid)',
    'public.staff_support_queue(text)',
    'public.staff_get_ticket(uuid)',
    'public.staff_update_ticket(uuid, text, text)',
    'public.staff_support_stats(integer)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
-- Anonymous tickets come from the public help page (with an e-mail; see the checks above).
revoke all on function public.create_support_ticket(text, text, text, text, jsonb, text) from public;
grant execute on function public.create_support_ticket(text, text, text, text, jsonb, text)
  to anon, authenticated;
