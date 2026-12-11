-- Analytics, error reporting, feature flags and the metrics dashboard (docs/PLAN-DE-EVENTOS.md).
--
-- Everything stays in this Supabase project: no third-party SDK, no new account, no cost.
-- * Product events go through public.track_events(): only names in private.event_catalog are
--   stored, and only the properties listed for each event, as short strings, numbers or
--   booleans. Message text, locations, names, emails and phone numbers never get in.
-- * Errors go through public.report_errors() (also before sign-in) and are grouped by
--   fingerprint. New groups and spikes send an alert to the team's ntfy topic.
-- * Consent: privacy_settings.analytics_enabled and crash_reports_enabled. Analytics is off
--   for minors. "Borrar mis datos de uso" calls public.delete_my_analytics().
-- * Feature flags and experiments: public.feature_flags, evaluated by public.my_flags() with a
--   stable bucket per person.
-- * Retention: raw events 90 days, errors 90 days, active days 400 days, daily totals forever.

-- ---------------------------------------------------------------------------------------------
-- 1. Consent
-- ---------------------------------------------------------------------------------------------
alter table public.privacy_settings
  add column analytics_enabled boolean not null default true,
  add column crash_reports_enabled boolean not null default true;
grant update (analytics_enabled, crash_reports_enabled) on public.privacy_settings to authenticated;

-- Minors: no product analytics, now and whenever the birth year says so.
update public.privacy_settings s set analytics_enabled = false
  where private.is_minor(s.user_id);

create or replace function private.after_birth_year() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if private.is_minor(new.user_id) then
    update public.privacy_settings
      set discoverable = false,
          analytics_enabled = false,
          profile_visibility = case when profile_visibility = 'public' then 'friends'
                                    else profile_visibility end,
          message_policy = case when message_policy = 'everyone' then 'friends'
                                else message_policy end
      where user_id = new.user_id;
  end if;
  return new;
end;
$$;

create function private.analytics_allowed(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select analytics_enabled from public.privacy_settings where user_id = u), false)
    and not private.is_minor(u);
$$;
revoke all on function private.analytics_allowed(uuid) from public;

-- ---------------------------------------------------------------------------------------------
-- 2. Event catalog and events
-- ---------------------------------------------------------------------------------------------
-- The tracking plan in the database. An event or property not listed here is dropped.
create table private.event_catalog (
  name text primary key check (name ~ '^[a-z][a-z0-9_]{2,39}$'),
  props text[] not null default '{}',
  description text not null
);

insert into private.event_catalog (name, props, description) values
  ('app_opened', '{cold}', 'La app pasa a primer plano'),
  ('session_started', '{}', 'Primera apertura tras 30 min sin uso'),
  ('signup_completed', '{}', 'Cuenta creada'),
  ('onboarding_completed', '{skipped}', 'Termina la bienvenida'),
  ('profile_completed', '{has_photo,has_username}', 'Guarda el perfil'),
  ('circle_created', '{from_friends,members}', 'Crea un círculo'),
  ('circle_joined', '{method}', 'Entra en un círculo (code, request, friends)'),
  ('invite_created', '{}', 'Genera un código de invitación'),
  ('invite_shared', '{channel}', 'Comparte el código'),
  ('location_sharing_started', '{mode}', 'Activa compartir ubicación'),
  ('location_sharing_paused', '{minutes}', 'Pausa la ubicación'),
  ('map_viewed', '{members}', 'Abre el mapa'),
  ('chat_opened', '{chat_kind}', 'Abre un chat (circle, direct, group)'),
  ('message_sent', '{kind,chat_kind}', 'Envía un mensaje (text, voice, photo)'),
  ('friend_request_sent', '{source}', 'Envía una solicitud de amistad'),
  ('friend_request_accepted', '{}', 'Acepta una solicitud'),
  ('search_performed', '{results}', 'Busca personas'),
  ('profile_viewed', '{relationship}', 'Abre un perfil ajeno'),
  ('report_submitted', '{reason,with_message}', 'Envía un reporte'),
  ('user_blocked', '{}', 'Bloquea a alguien'),
  ('help_article_viewed', '{slug}', 'Lee un artículo de ayuda'),
  ('notification_opened', '{type}', 'Abre la app desde un aviso'),
  ('setting_changed', '{setting,value}', 'Cambia un ajuste (sin datos personales)'),
  ('data_export_requested', '{}', 'Pide sus datos'),
  ('account_deletion_started', '{}', 'Empieza a borrar la cuenta'),
  ('experiment_exposure', '{flag,variant}', 'Ve una variante de un experimento'),
  ('perf_app_start', '{ms,cold}', 'Tiempo hasta la primera pantalla útil'),
  ('perf_screen_load', '{screen,ms}', 'Tiempo hasta que una pantalla muestra datos'),
  ('realtime_status', '{channel,status,down_ms}', 'Cambios de la conexión en tiempo real');

create table public.app_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles on delete cascade,
  name text not null,
  props jsonb not null default '{}'::jsonb,
  session_id uuid,
  app_version text,
  release text,
  platform text check (platform in ('ios', 'android', 'web')),
  occurred_at timestamptz not null,
  received_at timestamptz not null default now()
);
create index app_events_name_time_idx on public.app_events (name, occurred_at);
create index app_events_user_time_idx on public.app_events (user_id, occurred_at);
create index app_events_received_idx on public.app_events (received_at);
alter table public.app_events enable row level security;
-- No policies: written by track_events(), read by the owner's export and the admin RPCs.
revoke all on public.app_events from anon, authenticated;

-- One row per person per day with any activity: retention and DAU/MAU.
create table private.active_days (
  user_id uuid not null references public.profiles on delete cascade,
  day date not null,
  primary key (user_id, day)
);
create index active_days_day_idx on private.active_days (day);

create table private.event_quota (
  user_id uuid not null references public.profiles on delete cascade,
  day date not null,
  events integer not null default 0,
  errors integer not null default 0,
  primary key (user_id, day)
);

-- Keeps only the catalogued properties, as short scalars.
create function private.clean_props(event text, raw jsonb) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(k, v), '{}'::jsonb)
  from jsonb_each(case when jsonb_typeof(raw) = 'object' then raw else '{}'::jsonb end) as e(k, v)
  where k = any ((select props from private.event_catalog where name = event)::text[])
    and (jsonb_typeof(v) in ('number', 'boolean')
         or (jsonb_typeof(v) = 'string' and char_length(v #>> '{}') <= 40));
$$;
revoke all on function private.clean_props(text, jsonb) from public;

-- Batch of up to 50 events: [{name, props, session_id, occurred_at}], plus the app context.
-- Returns how many were stored. Without consent nothing is stored and it returns 0.
create function public.track_events(
  events jsonb,
  app_version text default null,
  release text default null,
  platform text default null
) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
  today date := (now() at time zone 'utc')::date;
  used integer;
  stored integer := 0;
begin
  if jsonb_typeof(events) <> 'array' or jsonb_array_length(events) = 0 then
    return 0;
  end if;
  if not private.analytics_allowed(uid) then
    return 0;
  end if;
  insert into private.active_days (user_id, day) values (uid, today) on conflict do nothing;

  select coalesce((select q.events from private.event_quota q
                   where q.user_id = uid and q.day = today), 0) into used;
  if used >= 1000 then
    return 0;
  end if;

  with input as (
    select e
    from jsonb_array_elements(events) with ordinality as t(e, n)
    where n <= least(50, 1000 - used)
  ), valid as (
    select i.e->>'name' as name,
      private.clean_props(i.e->>'name', i.e->'props') as props,
      case when (i.e->>'session_id') ~ '^[0-9a-f-]{36}$' then (i.e->>'session_id')::uuid end
        as session_id,
      -- Client clocks drift: keep their time only within the last 2 days.
      case when (i.e->>'occurred_at') ~ '^\d{4}-\d\d-\d\dT'
             and (i.e->>'occurred_at')::timestamptz between now() - interval '2 days'
                                                       and now() + interval '5 minutes'
           then (i.e->>'occurred_at')::timestamptz else now() end as occurred_at
    from input i
    where exists (select 1 from private.event_catalog c where c.name = i.e->>'name')
  )
  insert into public.app_events
    (user_id, name, props, session_id, app_version, release, platform, occurred_at)
  select uid, v.name, v.props, v.session_id, left(track_events.app_version, 20),
    left(track_events.release, 40),
    case when track_events.platform in ('ios', 'android', 'web') then track_events.platform end,
    v.occurred_at
  from valid v;
  get diagnostics stored = row_count;

  insert into private.event_quota (user_id, day, events) values (uid, today, stored)
  on conflict (user_id, day) do update set events = private.event_quota.events + excluded.events;
  return stored;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 3. Errors
-- ---------------------------------------------------------------------------------------------
create table public.client_errors (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles on delete cascade,
  fingerprint text not null check (fingerprint ~ '^[0-9a-z]{6,64}$'),
  name text not null,
  message text not null,
  stack text,
  fatal boolean not null default false,
  source text not null check (source in ('global', 'boundary', 'promise', 'query', 'manual')),
  screen text,
  app_version text,
  release text,
  platform text check (platform in ('ios', 'android', 'web')),
  os_version text,
  occurred_at timestamptz not null,
  received_at timestamptz not null default now()
);
create index client_errors_fingerprint_idx on public.client_errors (fingerprint, received_at);
create index client_errors_user_idx on public.client_errors (user_id);
create index client_errors_received_idx on public.client_errors (received_at);
alter table public.client_errors enable row level security;
revoke all on public.client_errors from anon, authenticated;

-- One row per distinct error ("issue").
create table private.error_groups (
  fingerprint text primary key,
  name text not null,
  message text not null,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  events integer not null default 0,
  first_release text,
  last_release text,
  status text not null default 'open' check (status in ('open', 'resolved', 'ignored')),
  alerted_at timestamptz
);
create index error_groups_last_seen_idx on private.error_groups (last_seen);

create function private.group_error() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into private.error_groups
    (fingerprint, name, message, first_seen, last_seen, events, first_release, last_release)
  values (new.fingerprint, new.name, new.message, now(), now(), 1, new.release, new.release)
  on conflict (fingerprint) do update
    set last_seen = now(),
        events = private.error_groups.events + 1,
        last_release = coalesce(excluded.last_release, private.error_groups.last_release),
        -- A resolved error that comes back in a new release is open again (a regression).
        status = case
          when private.error_groups.status = 'resolved'
               and excluded.last_release is distinct from private.error_groups.last_release
          then 'open' else private.error_groups.status end,
        alerted_at = case
          when private.error_groups.status = 'resolved'
               and excluded.last_release is distinct from private.error_groups.last_release
          then null else private.error_groups.alerted_at end;
  return new;
end;
$$;
revoke all on function private.group_error() from public;
create trigger client_errors_group after insert on public.client_errors
  for each row execute function private.group_error();

-- Strips what could identify someone from error text: emails, phone-like numbers, long ids,
-- tokens and URLs' query strings.
create function private.scrub(t text, max_len integer) returns text
language sql immutable set search_path = '' as $$
  select left(
    regexp_replace(
      regexp_replace(
        regexp_replace(
          regexp_replace(coalesce(t, ''),
            '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', '<email>', 'g'),
          '(\?|&)[^\s]*', '\1<query>', 'g'),
        'eyJ[A-Za-z0-9_-]{10,}(\.[A-Za-z0-9_-]+){0,2}', '<token>', 'g'),
      '\+?\d[\d\s().-]{7,}\d', '<number>', 'g'),
    max_len);
$$;

-- Batch of up to 20 errors. Works signed in or not; respects crash_reports_enabled.
create function public.report_errors(
  errors jsonb,
  app_version text default null,
  release text default null,
  platform text default null,
  os_version text default null
) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  today date := (now() at time zone 'utc')::date;
  used integer := 0;
  stored integer := 0;
begin
  if jsonb_typeof(errors) <> 'array' or jsonb_array_length(errors) = 0 then
    return 0;
  end if;
  if uid is not null then
    if not coalesce((select crash_reports_enabled from public.privacy_settings
                     where user_id = uid), true) then
      return 0;
    end if;
    select coalesce((select q.errors from private.event_quota q
                     where q.user_id = uid and q.day = today), 0) into used;
    if used >= 200 then
      return 0;
    end if;
  end if;
  -- A global brake so a loop in a release (or abuse without a session) cannot fill the disk.
  if (select count(*) from public.client_errors
      where received_at > now() - interval '1 hour') >= 5000 then
    return 0;
  end if;

  insert into public.client_errors
    (user_id, fingerprint, name, message, stack, fatal, source, screen, app_version, release,
     platform, os_version, occurred_at)
  select uid,
    lower(e->>'fingerprint'),
    private.scrub(coalesce(nullif(e->>'name', ''), 'Error'), 80),
    private.scrub(coalesce(nullif(e->>'message', ''), '(sin mensaje)'), 300),
    nullif(private.scrub(e->>'stack', 4000), ''),
    coalesce((e->>'fatal')::boolean, false),
    case when e->>'source' in ('global', 'boundary', 'promise', 'query', 'manual')
         then e->>'source' else 'manual' end,
    left(e->>'screen', 80),
    left(report_errors.app_version, 20),
    left(report_errors.release, 40),
    case when report_errors.platform in ('ios', 'android', 'web') then report_errors.platform end,
    left(report_errors.os_version, 20),
    case when (e->>'occurred_at') ~ '^\d{4}-\d\d-\d\dT'
           and (e->>'occurred_at')::timestamptz between now() - interval '2 days'
                                                     and now() + interval '5 minutes'
         then (e->>'occurred_at')::timestamptz else now() end
  from jsonb_array_elements(errors) with ordinality as t(e, n)
  where n <= least(20, 200 - used)
    and lower(e->>'fingerprint') ~ '^[0-9a-z]{6,64}$';
  get diagnostics stored = row_count;

  if uid is not null and stored > 0 then
    insert into private.event_quota (user_id, day, errors) values (uid, today, stored)
    on conflict (user_id, day) do update set errors = private.event_quota.errors + excluded.errors;
  end if;
  return stored;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 4. Feature flags and experiments
-- ---------------------------------------------------------------------------------------------
create table public.feature_flags (
  key text primary key check (key ~ '^[a-z][a-z0-9_]{2,39}$'),
  description text not null,
  enabled boolean not null default false,
  -- Share of people (0-100) who get it, by a stable bucket per person and flag.
  rollout smallint not null default 100 check (rollout between 0 and 100),
  -- Experiment arms, e.g. ["control","b"]. Empty: a plain on/off flag.
  variants text[] not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.feature_flags enable row level security;
revoke all on public.feature_flags from anon, authenticated;

-- Stable 0-99 bucket for a person and a key.
create function private.bucket(u uuid, salt text) returns integer
language sql immutable set search_path = '' as $$
  select (('x' || substr(md5(salt || ':' || u::text), 1, 8))::bit(32)::bigint % 100)::int;
$$;

-- The flags as they apply to me: on/off and my variant.
create function public.my_flags()
returns table (key text, enabled boolean, variant text)
language sql stable security definer set search_path = '' as $$
  select f.key,
    f.enabled and private.bucket(private.require_uid(), f.key) < f.rollout,
    case when f.enabled and private.bucket(private.require_uid(), f.key) < f.rollout
              and cardinality(f.variants) > 0
         then f.variants[1 + private.bucket(private.require_uid(), f.key || ':variant')
                             % cardinality(f.variants)]
    end
  from public.feature_flags f
  order by f.key;
$$;

-- ---------------------------------------------------------------------------------------------
-- 5. Admins and the dashboard
-- ---------------------------------------------------------------------------------------------
create table private.admins (
  user_id uuid primary key references public.profiles on delete cascade,
  added_at timestamptz not null default now()
);

create function private.require_admin() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := private.require_uid();
begin
  if not exists (select 1 from private.admins where user_id = uid) then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  return uid;
end;
$$;
revoke all on function private.require_admin() from public;

create function public.am_i_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.admins where user_id = auth.uid());
$$;

-- Daily totals kept after the raw data is purged.
create table private.metrics_daily (
  day date primary key,
  dau integer not null,
  wau integer not null,
  mau integer not null,
  new_users integer not null,
  events integer not null,
  errors integer not null,
  users_with_errors integer not null
);

create function private.rollup_day(d date) returns void
language sql security definer set search_path = '' as $$
  insert into private.metrics_daily
    (day, dau, wau, mau, new_users, events, errors, users_with_errors)
  select d,
    (select count(*) from private.active_days where day = d),
    (select count(distinct user_id) from private.active_days where day between d - 6 and d),
    (select count(distinct user_id) from private.active_days where day between d - 29 and d),
    (select count(*) from public.profiles where (created_at at time zone 'utc')::date = d),
    (select count(*) from public.app_events where (occurred_at at time zone 'utc')::date = d),
    (select count(*) from public.client_errors where (received_at at time zone 'utc')::date = d),
    (select count(distinct user_id) from public.client_errors
      where (received_at at time zone 'utc')::date = d)
  on conflict (day) do update set
    dau = excluded.dau, wau = excluded.wau, mau = excluded.mau, new_users = excluded.new_users,
    events = excluded.events, errors = excluded.errors,
    users_with_errors = excluded.users_with_errors;
$$;
revoke all on function private.rollup_day(date) from public;

-- Everything the dashboard shows, in one call. days: 7-90.
create function public.admin_metrics(days integer default 30) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  n integer := least(greatest(coalesce(days, 30), 7), 90);
  today date := (now() at time zone 'utc')::date;
  result jsonb;
begin
  perform private.require_admin();
  select jsonb_build_object(
    'generated_at', now(),
    'days', n,
    'totals', jsonb_build_object(
      'users', (select count(*) from public.profiles),
      'dau', (select count(*) from private.active_days where day = today),
      'wau', (select count(distinct user_id) from private.active_days where day > today - 7),
      'mau', (select count(distinct user_id) from private.active_days where day > today - 30),
      'new_7d', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
      'circles', (select count(*) from public.circles)
    ),
    -- Active people and sign-ups per day.
    'daily', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'day', g.d,
        'dau', (select count(*) from private.active_days a where a.day = g.d),
        'new_users', (select count(*) from public.profiles p
                      where (p.created_at at time zone 'utc')::date = g.d),
        'errors', (select count(*) from public.client_errors e
                   where (e.received_at at time zone 'utc')::date = g.d)
      ) order by g.d), '[]'::jsonb)
      from (select today - i as d from generate_series(0, n - 1) as i) g
    ),
    -- Classic retention: share of the people who signed up in the window and were active
    -- exactly 1, 7 and 30 days later (only cohorts old enough count).
    'retention', (
      select jsonb_build_object(
        'd1', private.retention_rate(1, n), 'd7', private.retention_rate(7, n),
        'd30', private.retention_rate(30, greatest(n, 60)))
    ),
    -- Activation funnel for people who signed up in the window.
    'funnel', private.funnel(n),
    -- Most used features (events by distinct people).
    'features', (
      select coalesce(jsonb_agg(jsonb_build_object('name', name, 'users', users, 'events', events)
                                order by users desc, events desc), '[]'::jsonb)
      from (
        select e.name, count(distinct e.user_id) as users, count(*) as events
        from public.app_events e
        where e.occurred_at > now() - make_interval(days => n)
          and e.name not like 'perf\_%' and e.name not in ('realtime_status', 'experiment_exposure')
        group by e.name
        order by users desc
        limit 20
      ) f
    ),
    -- Speed: median and p75 of the app start and screen loads.
    'performance', (
      select coalesce(jsonb_agg(jsonb_build_object('metric', metric, 'p50', p50, 'p75', p75,
                                                   'samples', samples) order by metric), '[]'::jsonb)
      from (
        select case when e.name = 'perf_app_start'
                    then 'app_start' || case when (e.props->>'cold')::boolean then '_cold' else '' end
                    else 'screen:' || coalesce(e.props->>'screen', '?') end as metric,
          percentile_cont(0.5) within group (order by (e.props->>'ms')::numeric)::int as p50,
          percentile_cont(0.75) within group (order by (e.props->>'ms')::numeric)::int as p75,
          count(*) as samples
        from public.app_events e
        where e.name in ('perf_app_start', 'perf_screen_load')
          and e.occurred_at > now() - make_interval(days => n)
          and jsonb_typeof(e.props->'ms') = 'number'
        group by 1
        having count(*) >= 3
      ) p
    ),
    -- Realtime health: drops and the median time to come back.
    'realtime', (
      select jsonb_build_object(
        'drops', count(*) filter (where e.props->>'status' in ('CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED')),
        'recoveries', count(*) filter (where e.props->>'status' = 'RECOVERED'),
        'median_down_ms', (percentile_cont(0.5) within group (order by (e.props->>'down_ms')::numeric)
                           filter (where jsonb_typeof(e.props->'down_ms') = 'number'))::int,
        'people_affected', count(distinct e.user_id)
          filter (where e.props->>'status' in ('CHANNEL_ERROR', 'TIMED_OUT')))
      from public.app_events e
      where e.name = 'realtime_status' and e.occurred_at > now() - make_interval(days => n)
    ),
    -- Errors by app version, and the top open issues.
    'errors_by_release', (
      select coalesce(jsonb_agg(jsonb_build_object('version', v, 'errors', errors, 'people', people,
                                                   'crashes', crashes) order by last desc), '[]'::jsonb)
      from (
        select coalesce(e.app_version, '?') || coalesce(' · ' || left(e.release, 7), '') as v,
          count(*) as errors, count(distinct e.user_id) as people,
          count(*) filter (where e.fatal) as crashes, max(e.received_at) as last
        from public.client_errors e
        where e.received_at > now() - make_interval(days => n)
        group by 1
        order by last desc
        limit 10
      ) r
    ),
    'issues', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'fingerprint', g.fingerprint, 'name', g.name, 'message', g.message,
        'events', g.events, 'first_seen', g.first_seen, 'last_seen', g.last_seen,
        'last_release', g.last_release, 'status', g.status,
        'people', (select count(distinct c.user_id) from public.client_errors c
                   where c.fingerprint = g.fingerprint)
      ) order by g.last_seen desc), '[]'::jsonb)
      from (select * from private.error_groups
            where status = 'open' and last_seen > now() - make_interval(days => n)
            order by last_seen desc limit 25) g
    ),
    'flags', (
      select coalesce(jsonb_agg(jsonb_build_object('key', key, 'enabled', enabled,
        'rollout', rollout, 'variants', variants) order by key), '[]'::jsonb)
      from public.feature_flags
    ),
    'history', (
      select coalesce(jsonb_agg(to_jsonb(m) order by m.day), '[]'::jsonb)
      from (select * from private.metrics_daily order by day desc limit 365) m
    )
  ) into result;
  return result;
end;
$$;

create function private.retention_rate(k integer, window_days integer) returns numeric
language sql stable security definer set search_path = '' as $$
  with cohort as (
    select p.id, (p.created_at at time zone 'utc')::date as d0
    from public.profiles p
    where p.created_at > now() - make_interval(days => window_days + k)
      and (p.created_at at time zone 'utc')::date <= (now() at time zone 'utc')::date - k
  )
  select case when count(*) = 0 then null
    else round(100.0 * count(*) filter (where exists (
      select 1 from private.active_days a where a.user_id = c.id and a.day = c.d0 + k
    )) / count(*), 1) end
  from cohort c;
$$;
revoke all on function private.retention_rate(integer, integer) from public;

-- Sign-up → profile → circle → first location → invite → first message, from the source tables
-- (counts only, never who).
create function private.funnel(window_days integer) returns jsonb
language sql stable security definer set search_path = '' as $$
  with cohort as (
    select id from public.profiles where created_at > now() - make_interval(days => window_days)
  )
  select jsonb_build_array(
    jsonb_build_object('step', 'signup', 'users', (select count(*) from cohort)),
    jsonb_build_object('step', 'profile', 'users', (
      select count(*) from cohort c join public.profiles p on p.id = c.id
      where p.avatar_url is not null or p.avatar_emoji is not null or p.username is not null)),
    jsonb_build_object('step', 'circle', 'users', (
      select count(distinct m.user_id) from public.circle_members m join cohort c on c.id = m.user_id)),
    jsonb_build_object('step', 'location', 'users', (
      select count(*) from cohort c
      where exists (select 1 from public.live_locations l where l.user_id = c.id))),
    jsonb_build_object('step', 'invite', 'users', (
      select count(distinct e.user_id) from public.app_events e join cohort c on c.id = e.user_id
      where e.name in ('invite_created', 'invite_shared'))),
    jsonb_build_object('step', 'message', 'users', (
      select count(*) from cohort c
      where exists (select 1 from public.messages m where m.sender_id = c.id)))
  );
$$;
revoke all on function private.funnel(integer) from public;

-- Admin actions on issues and flags.
create function public.admin_set_issue(fingerprint text, state text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  if state not in ('open', 'resolved', 'ignored') then
    raise exception 'invalid_state' using errcode = '22023';
  end if;
  update private.error_groups g set status = state
    where g.fingerprint = admin_set_issue.fingerprint;
  if not found then
    raise exception 'not_found' using errcode = '42501';
  end if;
end;
$$;

create function public.admin_set_flag(key text, enabled boolean, rollout integer default 100)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  update public.feature_flags f
    set enabled = admin_set_flag.enabled,
        rollout = least(greatest(coalesce(admin_set_flag.rollout, 100), 0), 100),
        updated_at = now()
    where f.key = admin_set_flag.key;
  if not found then
    raise exception 'not_found' using errcode = '42501';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 6. The person's rights
-- ---------------------------------------------------------------------------------------------
create function public.delete_my_analytics() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_uid();
begin
  delete from public.app_events where user_id = uid;
  delete from public.client_errors where user_id = uid;
  delete from private.active_days where user_id = uid;
  delete from private.event_quota where user_id = uid;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 7. Alerts to the team's ntfy topic
-- ---------------------------------------------------------------------------------------------
-- The topic lives only in the production database (never in the repository):
--   insert into private.ops_config values ('ntfy_topic', '<random topic>');
create table private.ops_config (
  key text primary key,
  value text not null
);

create table private.alert_log (
  kind text not null,
  sent_at timestamptz not null default now()
);
create index alert_log_kind_idx on private.alert_log (kind, sent_at);

-- Sends through pg_net when it exists (Supabase); a no-op in the test database.
create function private.notify_ops(title text, body text, priority integer default 3,
                                   tags text default 'warning') returns void
language plpgsql security definer set search_path = '' as $$
declare topic text := (select value from private.ops_config where key = 'ntfy_topic');
begin
  if topic is null or to_regnamespace('net') is null then
    return;
  end if;
  execute 'select net.http_post(url := $1, body := $2::jsonb, headers := $3::jsonb)'
    using 'https://ntfy.sh/',
          jsonb_build_object('topic', topic, 'title', left(title, 120), 'message', left(body, 1000),
                             'priority', priority, 'tags', jsonb_build_array(tags)),
          '{"Content-Type": "application/json"}';
end;
$$;
revoke all on function private.notify_ops(text, text, integer, text) from public;

-- Every 10 minutes: new issues, regressions and spikes.
create function private.check_alerts() returns void
language plpgsql security definer set search_path = '' as $$
declare
  g record;
  last_hour integer;
  baseline numeric;
begin
  for g in
    select * from private.error_groups
    where status = 'open' and alerted_at is null
    order by first_seen
    limit 5
  loop
    perform private.notify_ops(
      'Error nuevo: ' || g.name,
      g.message || E'\nVersión: ' || coalesce(g.last_release, '?') || E'\nVeces: ' || g.events);
    update private.error_groups set alerted_at = now() where fingerprint = g.fingerprint;
  end loop;

  select count(*) into last_hour from public.client_errors
    where received_at > now() - interval '1 hour';
  select count(*) / 23.0 into baseline from public.client_errors
    where received_at between now() - interval '24 hours' and now() - interval '1 hour';
  if last_hour >= 20 and last_hour > 5 * greatest(baseline, 1)
     and not exists (select 1 from private.alert_log
                     where kind = 'spike' and sent_at > now() - interval '1 hour') then
    perform private.notify_ops('Pico de errores',
      last_hour || ' errores en la última hora (lo normal: ' || round(baseline) || ')', 4,
      'rotating_light');
    insert into private.alert_log (kind) values ('spike');
  end if;
end;
$$;
revoke all on function private.check_alerts() from public;

-- Every morning: yesterday in three lines.
create function private.daily_digest() returns void
language plpgsql security definer set search_path = '' as $$
declare
  y date := (now() at time zone 'utc')::date - 1;
  m private.metrics_daily;
begin
  perform private.rollup_day(y);
  select * into m from private.metrics_daily where day = y;
  perform private.notify_ops('Presence ayer',
    'Activos: ' || m.dau || ' (MAU ' || m.mau || E')\nNuevos: ' || m.new_users ||
    E'\nErrores: ' || m.errors || ' (' || m.users_with_errors || ' personas)', 2, 'bar_chart');
end;
$$;
revoke all on function private.daily_digest() from public;

do $$
begin
  -- pg_net sends the alerts (Supabase Free includes it; the test database has none).
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then
    create extension if not exists pg_net with schema extensions;
  end if;
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('presence-alerts', '*/10 * * * *', 'select private.check_alerts()');
    perform cron.schedule('presence-digest', '7 12 * * *', 'select private.daily_digest()');
  else
    raise notice 'pg_cron not available: alerts and the daily digest are not scheduled';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 8. Grants
-- ---------------------------------------------------------------------------------------------
do $$
declare f text;
begin
  foreach f in array array[
    'public.track_events(jsonb, text, text, text)',
    'public.my_flags()',
    'public.am_i_admin()',
    'public.admin_metrics(integer)',
    'public.admin_set_issue(text, text)',
    'public.admin_set_flag(text, boolean, integer)',
    'public.delete_my_analytics()'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
-- Errors can be reported before signing in (a crash on the login screen).
revoke all on function public.report_errors(jsonb, text, text, text, text) from public;
grant execute on function public.report_errors(jsonb, text, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- 9. Daily purge
-- ---------------------------------------------------------------------------------------------
create or replace function private.purge_old_data() returns void
language sql security definer set search_path = '' as $$
  delete from public.location_history where recorded_at < now() - interval '7 days';
  delete from public.circle_invites where expires_at < now() - interval '1 day';
  delete from private.join_attempts where attempted_at < now() - interval '1 day';
  delete from private.friend_request_log where sent_at < now() - interval '1 day';
  delete from private.message_request_log where sent_at < now() - interval '1 day';
  delete from private.search_log where searched_at < now() - interval '1 day';
  delete from private.report_log where sent_at < now() - interval '1 day';
  delete from public.friendships
    where status = 'rejected' and responded_at < now() - interval '7 days';
  delete from public.circle_requests where created_at < now() - interval '30 days';
  update public.reports set evidence = '[]'::jsonb
    where status = 'resolved' and resolved_at < now() - interval '90 days'
      and evidence <> '[]'::jsonb;
  delete from public.reports
    where status = 'resolved' and resolved_at < now() - interval '1 year';
  delete from private.moderation_audit where created_at < now() - interval '2 years';
  delete from public.app_events where received_at < now() - interval '90 days';
  delete from public.client_errors where received_at < now() - interval '90 days';
  delete from private.error_groups
    where last_seen < now() - interval '90 days';
  delete from private.active_days where day < current_date - 400;
  delete from private.event_quota where day < current_date - 2;
  delete from private.alert_log where sent_at < now() - interval '7 days';
$$;
revoke all on function private.purge_old_data() from public, authenticated;
