-- Social network, phase 4: moderation (docs/SOCIAL.md, docs/MODERACION.md).
--
-- * Anyone can report a person or a message with a reason and an optional comment. A message
--   report attaches the last 5 messages from that person in that chat as evidence (the same
--   approach WhatsApp uses), so moderators never need general access to chats.
-- * Reports go to a queue (new, in review, resolved) ordered by severity: minors first.
-- * Moderators (private.moderators, added by hand in SQL) act through RPCs only: warn, mute,
--   temporary or permanent suspension, remove a message. Every step is written to an
--   append-only audit log.
-- * The person affected gets a notice with the rule and the reason, and can appeal once
--   within 30 days. Overturning an appeal lifts the restriction.
-- * Spam filters in the database: burst limit, the same text to many chats, and no links in
--   message requests.
-- * Privacy fix: the birth year moves to profile_private (owner only). On profiles, circle
--   mates could read it and realtime sent it with every profile change.

-- ---------------------------------------------------------------------------------------------
-- 0. Birth year, owner only
-- ---------------------------------------------------------------------------------------------
create table public.profile_private (
  user_id uuid primary key references public.profiles on delete cascade,
  birth_year smallint check (birth_year between 1900 and 2100),
  updated_at timestamptz not null default now()
);
alter table public.profile_private enable row level security;
create policy profile_private_select on public.profile_private for select to authenticated
  using (user_id = (select auth.uid()));
create policy profile_private_insert on public.profile_private for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy profile_private_update on public.profile_private for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.profile_private from anon;

insert into public.profile_private (user_id, birth_year)
  select id, birth_year from public.profiles where birth_year is not null;

create or replace function private.is_minor(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select extract(year from now())::int - birth_year < 18
       from public.profile_private where user_id = u),
    false
  );
$$;

create or replace function private.is_confirmed_adult(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select extract(year from now())::int - birth_year >= 19
       from public.profile_private where user_id = u),
    false
  );
$$;

-- Set once; support can correct it.
create function private.check_birth_year() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and old.birth_year is not null
     and new.birth_year is distinct from old.birth_year then
    raise exception 'birth_year_locked' using errcode = '42501';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.check_birth_year() from public;
create trigger profile_private_before_write
  before insert or update on public.profile_private
  for each row execute function private.check_birth_year();

-- A minor's settings are tightened as soon as the year is known.
create function private.after_birth_year() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if private.is_minor(new.user_id) then
    update public.privacy_settings
      set discoverable = false,
          profile_visibility = case when profile_visibility = 'public' then 'friends'
                                    else profile_visibility end,
          message_policy = case when message_policy = 'everyone' then 'friends'
                                else message_policy end
      where user_id = new.user_id;
  end if;
  return new;
end;
$$;
revoke all on function private.after_birth_year() from public;
create trigger profile_private_after_write
  after insert or update of birth_year on public.profile_private
  for each row execute function private.after_birth_year();

drop trigger profiles_after_birth_year on public.profiles;
drop function private.after_birth_year_set();

create or replace function private.check_profile_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.username is distinct from old.username then
    if new.username is not null then
      new.username := lower(new.username);
      if exists (select 1 from private.reserved_usernames where name = new.username) then
        raise exception 'username_reserved' using errcode = '22023';
      end if;
    end if;
    if old.username is not null
       and old.username_changed_at > now() - interval '14 days' then
      raise exception 'username_cooldown' using errcode = '54000';
    end if;
    new.username_changed_at := now();
  else
    new.username_changed_at := old.username_changed_at;
  end if;
  if new.bio is not null then
    new.bio := nullif(btrim(new.bio), '');
  end if;
  return new;
end;
$$;

alter table public.profiles drop column birth_year;

-- ---------------------------------------------------------------------------------------------
-- 1. Moderators and restrictions
-- ---------------------------------------------------------------------------------------------
create table private.moderators (
  user_id uuid primary key references public.profiles on delete cascade,
  added_at timestamptz not null default now()
);

create function private.is_moderator(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.moderators where user_id = u);
$$;
revoke all on function private.is_moderator(uuid) from public;

create function private.require_moderator() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := private.require_uid();
begin
  if not private.is_moderator(uid) then
    raise exception 'not_moderator' using errcode = '42501';
  end if;
  return uid;
end;
$$;
revoke all on function private.require_moderator() from public;

-- Current restrictions, derived from the actions (private.recompute_restrictions).
-- 'infinity' = permanent.
create table public.account_restrictions (
  user_id uuid primary key references public.profiles on delete cascade,
  muted_until timestamptz,
  suspended_until timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.account_restrictions enable row level security;
create policy account_restrictions_select on public.account_restrictions for select
  to authenticated using (user_id = (select auth.uid()));
revoke all on public.account_restrictions from anon;
revoke insert, update, delete on public.account_restrictions from authenticated;

create function private.is_suspended(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select suspended_until > now() from public.account_restrictions where user_id = u), false);
$$;

-- Suspended people are muted too.
create function private.is_muted(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select muted_until > now() or suspended_until > now()
       from public.account_restrictions where user_id = u),
    false);
$$;
revoke all on function private.is_suspended(uuid) from public;
revoke all on function private.is_muted(uuid) from public;

-- ---------------------------------------------------------------------------------------------
-- 2. Reports
-- ---------------------------------------------------------------------------------------------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles on delete set null,
  target_user_id uuid not null references public.profiles on delete cascade,
  message_id uuid references public.messages on delete set null,
  conversation_id uuid references public.conversations on delete set null,
  reason text not null check (reason in (
    'harassment', 'spam', 'sexual', 'minors', 'hate', 'impersonation', 'other')),
  comment text check (char_length(comment) between 1 and 500),
  -- Snapshot at report time: up to 5 messages {id, kind, body, created_at}. Never media.
  evidence jsonb not null default '[]'::jsonb,
  -- 1 = most urgent.
  priority smallint not null check (priority between 1 and 5),
  status text not null default 'new' check (status in ('new', 'in_review', 'resolved')),
  resolution text check (resolution in ('action_taken', 'no_violation', 'duplicate')),
  assigned_to uuid references public.profiles on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz,
  check ((status = 'resolved') = (resolution is not null))
);
create index reports_queue_idx on public.reports (status, priority, created_at);
create index reports_target_idx on public.reports (target_user_id, created_at);
create index reports_reporter_idx on public.reports (reporter_id, created_at);
create index reports_message_idx on public.reports (message_id);
create index reports_conversation_idx on public.reports (conversation_id);
create index reports_assigned_idx on public.reports (assigned_to);
alter table public.reports enable row level security;
-- Reporters see their own reports (status only through my_reports); writes go through RPCs.
create policy reports_select_own on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()));
revoke all on public.reports from anon;
revoke insert, update, delete on public.reports from authenticated;

create function private.report_priority(reason text) returns smallint
language sql immutable set search_path = '' as $$
  select case reason
    when 'minors' then 1
    when 'sexual' then 2
    when 'harassment' then 3
    when 'hate' then 3
    when 'impersonation' then 4
    else 5
  end::smallint;
$$;

create table private.report_log (
  user_id uuid not null references public.profiles on delete cascade,
  sent_at timestamptz not null default now()
);
create index report_log_user_idx on private.report_log (user_id, sent_at);

-- Report a person, optionally pointing at one of their messages. Returns the report id.
-- The same open report twice returns the existing one. 20 reports a day.
create function public.report_user(
  target uuid,
  reason text,
  comment text default null,
  message uuid default null,
  also_block boolean default false
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
  conv uuid;
  ev jsonb := '[]'::jsonb;
  existing uuid;
  new_id uuid;
  note text := nullif(btrim(coalesce(comment, '')), '');
begin
  if target is null or target = uid then
    raise exception 'self_report' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = target) then
    raise exception 'not_found' using errcode = '42501';
  end if;
  if reason is null or private.report_priority(reason) is null
     or reason not in ('harassment', 'spam', 'sexual', 'minors', 'hate', 'impersonation', 'other')
  then
    raise exception 'invalid_reason' using errcode = '22023';
  end if;
  if note is not null and char_length(note) > 500 then
    raise exception 'comment_too_long' using errcode = '22023';
  end if;

  if message is not null then
    -- Only a message I can see, sent by the person I report.
    select m.conversation_id into conv from public.messages m
      join public.conversation_members cm on cm.conversation_id = m.conversation_id
                                          and cm.user_id = uid
      where m.id = message and m.sender_id = target;
    if conv is null then
      raise exception 'not_found' using errcode = '42501';
    end if;
    select coalesce(jsonb_agg(e order by e->>'created_at'), '[]'::jsonb) into ev from (
      select jsonb_build_object('id', m.id, 'kind', m.kind, 'body', m.body,
                                'created_at', m.created_at) as e
      from public.messages m
      where m.conversation_id = conv and m.sender_id = target and m.deleted_at is null
        and m.created_at <= (select created_at from public.messages where id = message)
      order by m.created_at desc
      limit 5
    ) s;
  end if;

  select id into existing from public.reports
    where reporter_id = uid and target_user_id = target and status <> 'resolved'
      and message_id is not distinct from message
    limit 1;
  if existing is not null then
    if also_block then perform public.block_user(target); end if;
    return existing;
  end if;

  if (select count(*) from private.report_log
      where user_id = uid and sent_at > now() - interval '1 day') >= 20 then
    raise exception 'report_limit' using errcode = '54000';
  end if;
  insert into private.report_log (user_id) values (uid);

  insert into public.reports
    (reporter_id, target_user_id, message_id, conversation_id, reason, comment, evidence,
     priority)
  values
    (uid, target, message, conv, reason, note, ev, private.report_priority(reason))
  returning id into new_id;

  if also_block then
    perform public.block_user(target);
  end if;
  return new_id;
end;
$$;

-- My reports, newest first, without evidence or internal notes.
create function public.my_reports()
returns table (id uuid, reason text, status text, resolution text, created_at timestamptz,
               resolved_at timestamptz, target_name text)
language sql stable security definer set search_path = '' as $$
  select r.id, r.reason, r.status, r.resolution, r.created_at, r.resolved_at, p.display_name
  from public.reports r
  join public.profiles p on p.id = r.target_user_id
  where r.reporter_id = private.require_uid()
  order by r.created_at desc
  limit 50;
$$;

-- ---------------------------------------------------------------------------------------------
-- 3. Actions, audit log and appeals
-- ---------------------------------------------------------------------------------------------
create table public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  target_user_id uuid references public.profiles on delete set null,
  report_id uuid references public.reports on delete set null,
  moderator_id uuid references public.profiles on delete set null,
  action text not null check (action in ('warn', 'mute', 'suspend', 'ban', 'remove_content')),
  -- The rule that was broken (same list as report reasons).
  rule text not null check (rule in (
    'harassment', 'spam', 'sexual', 'minors', 'hate', 'impersonation', 'other')),
  -- Shown to the person: the statement of reasons.
  note_to_user text not null check (char_length(note_to_user) between 1 and 500),
  internal_note text check (char_length(internal_note) <= 1000),
  message_id uuid references public.messages on delete set null,
  ends_at timestamptz,
  created_at timestamptz not null default now(),
  reverted_at timestamptz,
  reverted_by uuid references public.profiles on delete set null,
  notified_at timestamptz,
  check ((action in ('mute', 'suspend', 'ban')) = (ends_at is not null))
);
create index moderation_actions_target_idx on public.moderation_actions (target_user_id, created_at);
create index moderation_actions_report_idx on public.moderation_actions (report_id);
create index moderation_actions_moderator_idx on public.moderation_actions (moderator_id);
create index moderation_actions_message_idx on public.moderation_actions (message_id);
create index moderation_actions_reverted_by_idx on public.moderation_actions (reverted_by);
alter table public.moderation_actions enable row level security;
-- No policies: read through my_moderation_notices (hides internal notes) or moderator RPCs.
revoke all on public.moderation_actions from anon, authenticated;

create table public.appeals (
  id uuid primary key default gen_random_uuid(),
  action_id uuid not null unique references public.moderation_actions on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  body text not null check (char_length(body) between 10 and 1000),
  status text not null default 'pending' check (status in ('pending', 'upheld', 'overturned')),
  decision_note text check (char_length(decision_note) <= 500),
  decided_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create index appeals_status_idx on public.appeals (status, created_at);
create index appeals_user_idx on public.appeals (user_id);
create index appeals_decided_by_idx on public.appeals (decided_by);
alter table public.appeals enable row level security;
revoke all on public.appeals from anon, authenticated;

-- Append-only: who did what, when. Nobody can update or delete it from the API.
create table private.moderation_audit (
  id bigint generated always as identity primary key,
  moderator_id uuid,
  event text not null,
  report_id uuid,
  action_id uuid,
  appeal_id uuid,
  target_user_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index moderation_audit_created_idx on private.moderation_audit (created_at);

create function private.audit(
  moderator uuid, event text, report uuid, action uuid, appeal uuid, target uuid,
  details jsonb default '{}'::jsonb
) returns void
language sql security definer set search_path = '' as $$
  insert into private.moderation_audit
    (moderator_id, event, report_id, action_id, appeal_id, target_user_id, details)
  values (moderator, event, report, action, appeal, target, coalesce(details, '{}'::jsonb));
$$;
revoke all on function private.audit(uuid, text, uuid, uuid, uuid, uuid, jsonb) from public;

-- Restrictions follow the live (not reverted, not expired) actions.
create function private.recompute_restrictions(u uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  mute_end timestamptz;
  suspend_end timestamptz;
begin
  select max(ends_at) into mute_end from public.moderation_actions
    where target_user_id = u and action = 'mute' and reverted_at is null and ends_at > now();
  select max(ends_at) into suspend_end from public.moderation_actions
    where target_user_id = u and action in ('suspend', 'ban') and reverted_at is null
      and ends_at > now();
  insert into public.account_restrictions (user_id, muted_until, suspended_until, updated_at)
    values (u, mute_end, suspend_end, now())
  on conflict (user_id) do update
    set muted_until = excluded.muted_until,
        suspended_until = excluded.suspended_until,
        updated_at = now();
  -- A suspended account disappears from search.
  if suspend_end is not null then
    update public.privacy_settings set discoverable = false where user_id = u and discoverable;
  end if;
end;
$$;
revoke all on function private.recompute_restrictions(uuid) from public;

-- My notices: what happened, which rule, why, until when, and whether I can still appeal.
create function public.my_moderation_notices()
returns table (
  id uuid, action text, rule text, note_to_user text, ends_at timestamptz,
  created_at timestamptz, reverted_at timestamptz, appeal_status text, can_appeal boolean
)
language sql stable security definer set search_path = '' as $$
  select a.id, a.action, a.rule, a.note_to_user, a.ends_at, a.created_at, a.reverted_at,
    ap.status,
    ap.id is null and a.reverted_at is null and a.created_at > now() - interval '30 days'
  from public.moderation_actions a
  left join public.appeals ap on ap.action_id = a.id
  where a.target_user_id = private.require_uid()
  order by a.created_at desc
  limit 50;
$$;

-- One appeal per action, within 30 days.
create function public.appeal_action(action uuid, body text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
  a public.moderation_actions;
  text_body text := btrim(coalesce(body, ''));
  new_id uuid;
begin
  select * into a from public.moderation_actions m
    where m.id = appeal_action.action and m.target_user_id = uid;
  if not found then
    raise exception 'not_found' using errcode = '42501';
  end if;
  if a.reverted_at is not null or a.created_at < now() - interval '30 days' then
    raise exception 'appeal_closed' using errcode = '22023';
  end if;
  if exists (select 1 from public.appeals where action_id = appeal_action.action) then
    raise exception 'already_appealed' using errcode = '23505';
  end if;
  if char_length(text_body) < 10 or char_length(text_body) > 1000 then
    raise exception 'appeal_length' using errcode = '22023';
  end if;
  insert into public.appeals (action_id, user_id, body) values (appeal_action.action, uid, text_body)
    returning id into new_id;
  perform private.audit(null, 'appeal_created', a.report_id, a.id, new_id, uid);
  return new_id;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 4. Moderator RPCs
-- ---------------------------------------------------------------------------------------------
create function public.am_i_moderator() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_moderator(auth.uid());
$$;

-- The queue: most urgent first, then the people with most reports, oldest first.
create function public.mod_list_reports(state text default 'new')
returns table (
  id uuid, reason text, priority smallint, status text, created_at timestamptz,
  target_user_id uuid, target_name text, target_username text, open_reports integer,
  has_comment boolean, has_evidence boolean, assigned_to_me boolean
)
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := private.require_moderator();
begin
  return query
  select r.id, r.reason, r.priority, r.status, r.created_at, r.target_user_id,
    p.display_name, p.username,
    (select count(distinct o.reporter_id)::int from public.reports o
      where o.target_user_id = r.target_user_id and o.status <> 'resolved'),
    r.comment is not null, jsonb_array_length(r.evidence) > 0, r.assigned_to = uid
  from public.reports r
  join public.profiles p on p.id = r.target_user_id
  where r.status = coalesce(state, 'new')
  order by r.priority,
    (select count(distinct o.reporter_id) from public.reports o
      where o.target_user_id = r.target_user_id and o.status <> 'resolved') desc,
    r.created_at
  limit 100;
end;
$$;

-- One report with its evidence. Opening it is logged and claims it ('in_review').
create function public.mod_get_report(report uuid)
returns table (
  id uuid, reason text, comment text, evidence jsonb, priority smallint, status text,
  resolution text, created_at timestamptz, target_user_id uuid, target_name text,
  target_username text, reporter_name text, message_id uuid, prior_actions integer,
  muted_until timestamptz, suspended_until timestamptz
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
    ar.muted_until, ar.suspended_until
  from public.profiles t
  left join public.profiles rp on rp.id = r.reporter_id
  left join public.account_restrictions ar on ar.user_id = r.target_user_id
  where t.id = r.target_user_id;
end;
$$;

-- Close a report without action, or reopen it.
create function public.mod_set_report_status(report uuid, state text, outcome text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_moderator();
  target uuid;
begin
  if state not in ('new', 'in_review', 'resolved')
     or (state = 'resolved') <> (outcome is not null)
     or outcome is not null and outcome not in ('action_taken', 'no_violation', 'duplicate') then
    raise exception 'invalid_state' using errcode = '22023';
  end if;
  update public.reports
    set status = state, resolution = outcome, updated_at = now(),
        assigned_to = case when state = 'new' then null else uid end,
        resolved_at = case when state = 'resolved' then now() end
    where id = report
    returning target_user_id into target;
  if target is null then
    raise exception 'not_found' using errcode = '42501';
  end if;
  perform private.audit(uid, 'report_' || state, report, null, null, target,
                        jsonb_build_object('resolution', outcome));
end;
$$;

-- Act on a person. days: length of a mute or suspension (1-365); ignored for warn, ban and
-- remove_content. remove_content needs a message from that person. Resolves the report.
create function public.mod_take_action(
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
    if message is null or not exists (
      select 1 from public.messages where id = message and sender_id = target) then
      raise exception 'not_found' using errcode = '42501';
    end if;
    update public.messages
      set body = null, payload = null, deleted_at = coalesce(deleted_at, now())
      where id = message;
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

-- Undo an action (a mistake, or an appeal won). Lifts its restriction.
create function public.mod_revert_action(action uuid, reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_moderator();
  target uuid;
begin
  update public.moderation_actions m
    set reverted_at = now(), reverted_by = uid
    where m.id = mod_revert_action.action and m.reverted_at is null
    returning target_user_id into target;
  if not found then
    raise exception 'not_found' using errcode = '42501';
  end if;
  if target is not null then
    perform private.recompute_restrictions(target);
  end if;
  perform private.audit(uid, 'action_reverted', null, mod_revert_action.action, null, target,
                        jsonb_build_object('reason', reason));
end;
$$;

create function public.mod_list_appeals(state text default 'pending')
returns table (
  id uuid, action_id uuid, action text, rule text, note_to_user text, body text,
  status text, created_at timestamptz, user_id uuid, user_name text, ends_at timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_moderator();
  return query
  select ap.id, a.id, a.action, a.rule, a.note_to_user, ap.body, ap.status, ap.created_at,
    ap.user_id, p.display_name, a.ends_at
  from public.appeals ap
  join public.moderation_actions a on a.id = ap.action_id
  join public.profiles p on p.id = ap.user_id
  where ap.status = coalesce(state, 'pending')
  order by ap.created_at
  limit 100;
end;
$$;

-- A different moderator from the one who acted should decide (enforced when there are two or
-- more moderators).
create function public.mod_decide_appeal(appeal uuid, overturn boolean, note text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_moderator();
  ap public.appeals;
  acting uuid;
begin
  select * into ap from public.appeals where id = appeal;
  if not found then
    raise exception 'not_found' using errcode = '42501';
  end if;
  if ap.status <> 'pending' then
    raise exception 'already_decided' using errcode = '22023';
  end if;
  select moderator_id into acting from public.moderation_actions where id = ap.action_id;
  if acting = uid and (select count(*) from private.moderators) > 1 then
    raise exception 'same_moderator' using errcode = '42501';
  end if;
  update public.appeals
    set status = case when overturn then 'overturned' else 'upheld' end,
        decision_note = nullif(btrim(coalesce(note, '')), ''),
        decided_by = uid, decided_at = now()
    where id = appeal;
  if overturn then
    update public.moderation_actions set reverted_at = now(), reverted_by = uid
      where id = ap.action_id and reverted_at is null;
    perform private.recompute_restrictions(ap.user_id);
  end if;
  perform private.audit(uid, case when overturn then 'appeal_overturned' else 'appeal_upheld' end,
                        null, ap.action_id, appeal, ap.user_id);
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 5. Restrictions take effect
-- ---------------------------------------------------------------------------------------------
-- Muted: no messages in direct or group chats, no new chats, no friend requests. Circle chats
-- keep working: Presence is also a safety tool for families. Suspended: no messages anywhere.
-- Location sharing is never cut by moderation.
create or replace function private.can_post(conversation uuid, me uuid, kind text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  c record;
  peer uuid;
  perm text;
begin
  select id, conversations.kind as ckind, request_state, request_by
    into c from public.conversations where id = conversation;
  if not found then
    return false;
  end if;
  if private.is_suspended(me) then
    return false;
  end if;
  if c.ckind = 'circle' then
    return true;
  end if;
  if private.is_muted(me) then
    return false;
  end if;
  if c.ckind <> 'direct' then
    return true;
  end if;
  peer := private.direct_peer(conversation, me);
  perm := private.message_permission(me, peer);
  if perm in ('blocked', 'closed') then
    return coalesce(
      perm = 'closed'
        and c.request_state = 'pending'
        and c.request_by = peer,
      false);
  end if;
  if perm = 'allowed' or c.request_state = 'accepted' then
    return true;
  end if;
  if c.request_state = 'pending' then
    if c.request_by = peer then
      return true;
    end if;
    return kind = 'text' and (
      select count(*) from public.messages m
      where m.conversation_id = conversation and m.sender_id = me
    ) < 3;
  end if;
  return false;
end;
$$;

create function private.guard_restricted() returns trigger
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then
    return new;
  end if;
  if tg_table_name = 'conversations' then
    if new.kind = 'circle' then
      return new;
    end if;
  end if;
  if private.is_muted(uid) then
    raise exception 'account_restricted' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_restricted() from public;

create trigger conversations_guard_restricted
  before insert on public.conversations
  for each row execute function private.guard_restricted();
create trigger friendships_guard_restricted
  before insert on public.friendships
  for each row execute function private.guard_restricted();

-- ---------------------------------------------------------------------------------------------
-- 6. Spam filters
-- ---------------------------------------------------------------------------------------------
create index messages_sender_created_idx on public.messages (sender_id, created_at desc);
drop index if exists public.messages_sender_id_idx;

create function private.spam_filter() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  c record;
begin
  -- Burst: more than 20 messages in 30 seconds.
  if (select count(*) from public.messages
      where sender_id = new.sender_id and created_at > now() - interval '30 seconds') >= 20 then
    raise exception 'slow_down' using errcode = '54000';
  end if;
  if new.kind = 'text' and new.body is not null and char_length(new.body) >= 20 then
    -- The same text to 5 or more chats in 10 minutes.
    if (select count(distinct conversation_id) from public.messages
        where sender_id = new.sender_id and body = new.body
          and conversation_id <> new.conversation_id
          and created_at > now() - interval '10 minutes') >= 4 then
      raise exception 'spam_suspected' using errcode = '54000';
    end if;
  end if;
  -- No links in a message request (the classic phishing vector).
  select request_state, request_by into c from public.conversations
    where id = new.conversation_id;
  if c.request_state = 'pending' and c.request_by = new.sender_id
     and new.body ~* '(https?://|www\.|[a-z0-9-]+\.(com|net|org|io|ly|me|app|link|xyz)(/|\s|$))'
  then
    raise exception 'links_not_allowed' using errcode = '22023';
  end if;
  return new;
end;
$$;
revoke all on function private.spam_filter() from public;

create trigger messages_spam_filter
  before insert on public.messages
  for each row execute function private.spam_filter();

-- ---------------------------------------------------------------------------------------------
-- 7. Search hides suspended accounts
-- ---------------------------------------------------------------------------------------------
create or replace function public.search_people(query text, page integer default 0)
returns table (
  id uuid,
  username text,
  display_name text,
  avatar_url text,
  avatar_emoji text,
  color text,
  mutual_friends integer,
  relationship text
)
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
  q text := private.fold(btrim(coalesce(query, '')));
  handle text;
begin
  q := regexp_replace(q, '\s+', ' ', 'g');
  handle := ltrim(q, '@');
  if char_length(handle) < 2 or char_length(handle) > 40 then
    return;
  end if;
  if page < 0 or page > 4 then
    return;
  end if;
  perform private.throttle_search(uid);

  return query
  with hits as (
    select p.id, p.username, p.display_name, p.avatar_url, p.avatar_emoji, p.color,
      s.profile_visibility,
      case
        when p.username = handle then 0
        when p.username like replace(replace(handle, '_', '\_'), '%', '\%') || '%' then 1
        when private.fold(p.display_name) like replace(replace(q, '_', '\_'), '%', '\%') || '%' then 2
        else 3
      end as rank,
      greatest(
        extensions.similarity(coalesce(p.username, ''), handle),
        extensions.similarity(private.fold(p.display_name), q)
      ) as score
    from public.profiles p
    join public.privacy_settings s on s.user_id = p.id
    where s.discoverable
      and s.profile_visibility <> 'private'
      and p.id <> uid
      and private.is_confirmed_adult(p.id)
      and not private.is_suspended(p.id)
      and not private.is_blocked_between(uid, p.id)
      and (
        p.username like replace(replace(handle, '_', '\_'), '%', '\%') || '%'
        or private.fold(p.display_name) like '%' || replace(replace(q, '_', '\_'), '%', '\%') || '%'
        or extensions.similarity(coalesce(p.username, ''), handle) > 0.3
        or extensions.similarity(private.fold(p.display_name), q) > 0.3
      )
  )
  select h.id, h.username, h.display_name,
    case when h.profile_visibility = 'public' then h.avatar_url end,
    case when h.profile_visibility = 'public' then h.avatar_emoji end,
    h.color,
    (select count(*)::int from private.my_friends() mf where private.are_friends(mf, h.id)),
    (select r.state from public.relationship_with(h.id) r)
  from hits h
  order by h.rank, h.score desc, h.display_name, h.id
  limit 20 offset page * 20;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 8. Grants
-- ---------------------------------------------------------------------------------------------
do $$
declare f text;
begin
  foreach f in array array[
    'public.report_user(uuid, text, text, uuid, boolean)',
    'public.my_reports()',
    'public.my_moderation_notices()',
    'public.appeal_action(uuid, text)',
    'public.am_i_moderator()',
    'public.mod_list_reports(text)',
    'public.mod_get_report(uuid)',
    'public.mod_set_report_status(uuid, text, text)',
    'public.mod_take_action(uuid, text, text, text, uuid, integer, uuid, text)',
    'public.mod_revert_action(uuid, text)',
    'public.mod_list_appeals(text)',
    'public.mod_decide_appeal(uuid, boolean, text)',
    'public.search_people(text, integer)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 9. Daily purge: everything from before, plus report data retention
-- ---------------------------------------------------------------------------------------------
-- Evidence is the most sensitive part of a report: it is emptied 90 days after resolution.
-- Resolved reports go after a year; the audit log after two.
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
$$;
revoke all on function private.purge_old_data() from public, authenticated;
