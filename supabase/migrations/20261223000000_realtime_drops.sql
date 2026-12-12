-- Realtime outages in the admin metrics: one outage drops every channel at once, so it was
-- counted three times (24 "caídas" were 8). The app also stops reporting drops that happen in
-- the background, where Android suspends the network on purpose (src/lib/realtime.ts).
create or replace function public.admin_metrics(days integer default 30) returns jsonb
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
        -- One outage drops every channel at once (map, chats, social): count it once, grouping
        -- the channel events of a session that start within the same 10 seconds.
        'drops', count(distinct (e.session_id, floor(extract(epoch from e.occurred_at) / 10)))
          filter (where e.props->>'status' in ('CHANNEL_ERROR', 'TIMED_OUT', 'CLOSED')),
        'recoveries', count(distinct (e.session_id, floor(extract(epoch from e.occurred_at) / 10)))
          filter (where e.props->>'status' = 'RECOVERED'),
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
