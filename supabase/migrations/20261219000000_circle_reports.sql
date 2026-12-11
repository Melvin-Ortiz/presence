-- Reports about a circle. A circle report is a normal report whose target is the circle's
-- creator, plus the circle itself, so the existing queue, actions, notices and appeals work
-- unchanged. Only members can report their circle. Evidence is a snapshot (name and size), so
-- the report still reads the same if the circle is renamed or deleted afterwards.

alter table public.reports
  add column circle_id uuid references public.circles on delete set null;
create index reports_circle_idx on public.reports (circle_id);

-- Report a circle I belong to. Returns the report id. The same open report twice returns the
-- existing one. Shares the 20-a-day limit of report_user.
create function public.report_circle(circle uuid, reason text, comment text default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
  c public.circles;
  members integer;
  owner_name text;
  existing uuid;
  new_id uuid;
  note text := nullif(btrim(coalesce(comment, '')), '');
begin
  select * into c from public.circles
    where id = circle
      and exists (select 1 from public.circle_members m
                  where m.circle_id = circle and m.user_id = uid);
  if not found then
    raise exception 'not_found' using errcode = '42501';
  end if;
  if c.created_by = uid then
    raise exception 'self_report' using errcode = '22023';
  end if;
  if reason is null
     or reason not in ('harassment', 'spam', 'sexual', 'minors', 'hate', 'impersonation', 'other')
  then
    raise exception 'invalid_reason' using errcode = '22023';
  end if;
  if note is not null and char_length(note) > 500 then
    raise exception 'comment_too_long' using errcode = '22023';
  end if;

  select id into existing from public.reports
    where reporter_id = uid and circle_id = c.id and status <> 'resolved'
    limit 1;
  if existing is not null then
    return existing;
  end if;

  if (select count(*) from private.report_log
      where user_id = uid and sent_at > now() - interval '1 day') >= 20 then
    raise exception 'report_limit' using errcode = '54000';
  end if;
  insert into private.report_log (user_id) values (uid);

  select count(*)::int into members from public.circle_members where circle_id = c.id;
  select display_name into owner_name from public.profiles where id = c.created_by;

  insert into public.reports
    (reporter_id, target_user_id, circle_id, reason, comment, evidence, priority)
  values
    (uid, c.created_by, c.id, reason, note,
     jsonb_build_array(jsonb_build_object(
       'id', c.id, 'kind', 'text',
       'body', 'Círculo «' || c.name || '» · ' || members || ' personas · creado por '
               || coalesce(owner_name, 'cuenta eliminada'),
       'created_at', now())),
     private.report_priority(reason))
  returning id into new_id;
  return new_id;
end;
$$;

-- My reports now show the circle's name when the report is about a circle. Same columns.
create or replace function public.my_reports()
returns table (id uuid, reason text, status text, resolution text, created_at timestamptz,
               resolved_at timestamptz, target_name text)
language sql stable security definer set search_path = '' as $$
  select r.id, r.reason, r.status, r.resolution, r.created_at, r.resolved_at,
         coalesce(
           (select '«' || c.name || '»' from public.circles c where c.id = r.circle_id),
           p.display_name)
  from public.reports r
  join public.profiles p on p.id = r.target_user_id
  where r.reporter_id = private.require_uid()
  order by r.created_at desc
  limit 50;
$$;

-- The queue and the detail gain the circle (id and name), so the panel can say what was reported.
drop function public.mod_list_reports(text);
create function public.mod_list_reports(state text default 'new')
returns table (
  id uuid, reason text, priority smallint, status text, created_at timestamptz,
  target_user_id uuid, target_name text, target_username text, open_reports integer,
  has_comment boolean, has_evidence boolean, assigned_to_me boolean,
  circle_id uuid, circle_name text
)
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := private.require_moderator();
begin
  return query
  select r.id, r.reason, r.priority, r.status, r.created_at, r.target_user_id,
    p.display_name, p.username,
    (select count(distinct o.reporter_id)::int from public.reports o
      where o.target_user_id = r.target_user_id and o.status <> 'resolved'),
    r.comment is not null, jsonb_array_length(r.evidence) > 0, r.assigned_to = uid,
    r.circle_id, c.name
  from public.reports r
  join public.profiles p on p.id = r.target_user_id
  left join public.circles c on c.id = r.circle_id
  where r.status = coalesce(state, 'new')
  order by r.priority,
    (select count(distinct o.reporter_id) from public.reports o
      where o.target_user_id = r.target_user_id and o.status <> 'resolved') desc,
    r.created_at
  limit 100;
end;
$$;

drop function public.mod_get_report(uuid);
create function public.mod_get_report(report uuid)
returns table (
  id uuid, reason text, comment text, evidence jsonb, priority smallint, status text,
  resolution text, created_at timestamptz, target_user_id uuid, target_name text,
  target_username text, reporter_name text, message_id uuid, prior_actions integer,
  muted_until timestamptz, suspended_until timestamptz, circle_id uuid, circle_name text
)
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_moderator();
  r public.reports;
begin
  select * into r from public.reports where reports.id = report;
  if not found then
    raise exception 'not_found' using errcode = '42501';
  end if;
  if r.status = 'new' then
    update public.reports set status = 'in_review', assigned_to = uid, updated_at = now()
      where reports.id = report;
    r.status := 'in_review';
  end if;
  perform private.audit(uid, 'report_viewed', report, null, null, r.target_user_id);
  return query select r.id, r.reason, r.comment, r.evidence, r.priority, r.status,
    r.resolution, r.created_at, r.target_user_id, t.display_name, t.username,
    rp.display_name, r.message_id,
    (select count(*)::int from public.moderation_actions a
      where a.target_user_id = r.target_user_id and a.reverted_at is null),
    ar.muted_until, ar.suspended_until, r.circle_id,
    (select c.name from public.circles c where c.id = r.circle_id)
  from public.profiles t
  left join public.profiles rp on rp.id = r.reporter_id
  left join public.account_restrictions ar on ar.user_id = r.target_user_id
  where t.id = r.target_user_id;
end;
$$;

-- remove_content on a circle report renames the circle to a neutral name (the only content a
-- circle has). Everything else in this function is unchanged.
create or replace function public.mod_take_action(
  target uuid,
  action text,
  rule text,
  note_to_user text,
  report uuid default null,
  days integer default null,
  message uuid default null,
  internal_note text default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_moderator();
  ends timestamptz;
  new_id uuid;
  note text := btrim(coalesce(note_to_user, ''));
begin
  if target is null or target = uid then
    raise exception 'invalid_target' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = target) then
    raise exception 'not_found' using errcode = '42501';
  end if;
  if action not in ('warn', 'mute', 'suspend', 'ban', 'remove_content') then
    raise exception 'invalid_action' using errcode = '22023';
  end if;
  if char_length(note) = 0 then
    raise exception 'note_required' using errcode = '22023';
  end if;
  if action in ('mute', 'suspend') then
    if days is null or days < 1 or days > 365 then
      raise exception 'invalid_days' using errcode = '22023';
    end if;
    ends := now() + make_interval(days => days);
  elsif action = 'ban' then
    ends := 'infinity';
  end if;
  if action = 'remove_content' then
    if message is null then
      -- A circle report: the content is the circle's name. Replace it with a neutral one.
      if report is null or not exists (
        select 1 from public.reports r join public.circles c on c.id = r.circle_id
        where r.id = report and c.created_by = target) then
        raise exception 'not_found' using errcode = '42501';
      end if;
      update public.circles c set name = 'Círculo'
        from public.reports r where r.id = report and c.id = r.circle_id;
    else
      if not exists (
        select 1 from public.messages where id = message and sender_id = target) then
        raise exception 'not_found' using errcode = '42501';
      end if;
      update public.messages
        set body = null, payload = null, deleted_at = coalesce(deleted_at, now())
        where id = message;
    end if;
  end if;
  if report is not null and not exists (
    select 1 from public.reports where id = report and target_user_id = target) then
    raise exception 'not_found' using errcode = '42501';
  end if;

  insert into public.moderation_actions
    (target_user_id, report_id, moderator_id, action, rule, note_to_user, internal_note,
     message_id, ends_at)
  values
    (target, report, uid, action, rule, note, nullif(btrim(coalesce(internal_note, '')), ''),
     message, ends)
  returning id into new_id;

  perform private.recompute_restrictions(target);
  if report is not null then
    update public.reports
      set status = 'resolved', resolution = 'action_taken', resolved_at = now(),
          updated_at = now(), assigned_to = uid
      where id = report;
  end if;
  perform private.audit(uid, 'action_' || action, report, new_id, null, target,
                        jsonb_build_object('rule', rule, 'days', days));
  return new_id;
end;
$$;

revoke all on function public.report_circle(uuid, text, text) from public, anon;
grant execute on function public.report_circle(uuid, text, text) to authenticated;
revoke all on function public.mod_list_reports(text) from public, anon;
grant execute on function public.mod_list_reports(text) to authenticated;
revoke all on function public.mod_get_report(uuid) from public, anon;
grant execute on function public.mod_get_report(uuid) to authenticated;
