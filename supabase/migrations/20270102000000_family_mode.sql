-- Family mode (D37): a family circle with guardians (adults) and minors.
-- Transparent by design: the minor accepts a screen that says what guardians see. While the
-- minor is under 18 and a guardian is in the circle, the minor cannot pause, hide from a
-- guardian or leave; a pause is asked for and a guardian approves it. Guardians read the
-- minor's history for 30 days and are told when the minor stops sending the location or
-- turns off a permission. At 18 every restriction ends by itself (is_minor turns false).
-- Everything is enforced here, not only in the app.

-- ---------------------------------------------------------------------------
-- 1. Data
-- ---------------------------------------------------------------------------
alter table public.circles
  add column kind text not null default 'normal' check (kind in ('normal', 'family'));

-- In a family circle every guardian is an admin (invites, removing) and every minor a member.
alter table public.circle_members
  add column family_role text check (family_role in ('guardian', 'child')),
  add column family_consent_at timestamptz;

alter table public.circle_invites
  add column family_role text check (family_role in ('guardian', 'child'));

-- ---------------------------------------------------------------------------
-- 2. Who is a restricted minor
-- ---------------------------------------------------------------------------
create function private.has_guardian(circle uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.circle_members
    where circle_id = circle and family_role = 'guardian'
  );
$$;

-- A minor in this family circle with a guardian present: the rules below apply.
create function private.is_family_child_in(circle uuid, u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.circle_members m
    where m.circle_id = circle and m.user_id = u and m.family_role = 'child'
  ) and private.is_minor(u) and private.has_guardian(circle);
$$;

create function private.is_family_child(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.circle_members m
    where m.user_id = u and m.family_role = 'child'
      and private.is_family_child_in(m.circle_id, u)
  );
$$;

-- Minors I am a guardian of (any family circle).
create function private.my_family_children() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select c.user_id
  from public.circle_members g
  join public.circle_members c on c.circle_id = g.circle_id and c.family_role = 'child'
  where g.user_id = auth.uid() and g.family_role = 'guardian';
$$;

-- Guardians of a minor (any family circle), for notices.
create function private.guardians_of(child uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select distinct g.user_id
  from public.circle_members c
  join public.circle_members g on g.circle_id = c.circle_id and g.family_role = 'guardian'
  where c.user_id = child and c.family_role = 'child';
$$;

-- Guardians must have told their birth year (set once) and be 18 or more.
create function private.is_known_adult(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profile_private where user_id = u and birth_year is not null)
     and not private.is_minor(u);
$$;
revoke all on function private.is_known_adult(uuid) from public;

revoke all on function private.has_guardian(uuid) from public;
revoke all on function private.is_family_child_in(uuid, uuid) from public;
revoke all on function private.is_family_child(uuid) from public;
revoke all on function private.my_family_children() from public;
revoke all on function private.guardians_of(uuid) from public;
grant execute on function private.has_guardian(uuid) to authenticated;
grant execute on function private.is_family_child_in(uuid, uuid) to authenticated;
grant execute on function private.is_family_child(uuid) to authenticated;
grant execute on function private.my_family_children() to authenticated;
grant execute on function private.guardians_of(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Notices to a person (Expo push on Android, ntfy otherwise), sent from the database
-- ---------------------------------------------------------------------------
create function private.notify_user(uid uuid, title text, body text, url text,
                                    priority integer default 4) returns void
language plpgsql security definer set search_path = '' as $$
declare
  tokens text[];
  topic text;
begin
  if to_regnamespace('net') is null then
    return; -- test database: no pg_net
  end if;
  select array_agg(token) into tokens from public.push_tokens where user_id = uid;
  if tokens is not null and array_length(tokens, 1) > 0 then
    execute 'select net.http_post(url := $1, body := $2::jsonb, headers := $3::jsonb)'
      using 'https://exp.host/--/api/v2/push/send',
            (select jsonb_agg(jsonb_build_object(
               'to', t, 'title', left(title, 120), 'body', left(body, 300),
               'data', jsonb_build_object('url', url), 'channelId', 'messages',
               'priority', 'high', 'sound', 'default', 'ttl', 86400))
             from unnest(tokens) t),
            '{"Content-Type": "application/json", "Accept": "application/json"}';
    return;
  end if;
  select ntfy_topic into topic from public.notification_settings where user_id = uid;
  if topic is null then
    return;
  end if;
  execute 'select net.http_post(url := $1, body := $2::jsonb, headers := $3::jsonb)'
    using 'https://ntfy.sh/',
          jsonb_build_object('topic', topic, 'title', left(title, 120),
                             'message', left(body, 300), 'click', url,
                             'priority', priority, 'tags', jsonb_build_array('family')),
          '{"Content-Type": "application/json"}';
end;
$$;
revoke all on function private.notify_user(uuid, text, text, text, integer) from public;

create function private.notify_guardians(child uuid, body text, url text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  g uuid;
begin
  for g in select private.guardians_of(child) loop
    perform private.notify_user(g, 'Presence · Familia', body, url);
  end loop;
end;
$$;
revoke all on function private.notify_guardians(uuid, text, text) from public;

create function private.first_name(u uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(nullif(split_part(display_name, ' ', 1), ''), 'Tu familiar')
  from public.profiles where id = u;
$$;
revoke all on function private.first_name(uuid) from public;

-- ---------------------------------------------------------------------------
-- 4. Creating a family circle and inviting
-- ---------------------------------------------------------------------------
create function public.create_family_circle(name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
  new_circle uuid;
begin
  if not private.is_known_adult(uid) then
    raise exception 'family_guardian_must_be_adult' using errcode = '42501';
  end if;
  new_circle := public.create_circle(name);
  update public.circles set kind = 'family' where id = new_circle;
  update public.circle_members set family_role = 'guardian', family_consent_at = now()
    where circle_id = new_circle and user_id = uid;
  return new_circle;
end;
$$;
revoke all on function public.create_family_circle(text) from public, anon;
grant execute on function public.create_family_circle(text) to authenticated;

-- Family circles invite with a role; the plain invite is for normal circles only.
create or replace function public.create_invite(circle uuid) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if (select kind from public.circles where id = circle) = 'family' then
    raise exception 'use_family_invite' using errcode = '22023';
  end if;
  return private.new_invite(circle, null);
end;
$$;

create function public.create_family_invite(circle uuid, as_role text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if as_role not in ('guardian', 'child') then
    raise exception 'invalid_role' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.circle_members m join public.circles c on c.id = m.circle_id
    where m.circle_id = circle and m.user_id = auth.uid()
      and m.family_role = 'guardian' and c.kind = 'family'
  ) then
    raise exception 'not_guardian' using errcode = '42501';
  end if;
  return private.new_invite(circle, as_role);
end;
$$;
revoke all on function public.create_family_invite(uuid, text) from public, anon;
grant execute on function public.create_family_invite(uuid, text) to authenticated;

create function private.new_invite(circle uuid, as_role text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea;
  new_code text;
begin
  if not private.is_circle_admin(circle) then
    raise exception 'not_circle_admin' using errcode = '42501';
  end if;
  loop
    bytes := uuid_send(gen_random_uuid());
    new_code := '';
    for i in 0..5 loop
      new_code := new_code || substr(alphabet, (get_byte(bytes, i) % 32) + 1, 1);
    end loop;
    begin
      insert into public.circle_invites (circle_id, code, created_by, family_role)
        values (circle, new_code, auth.uid(), as_role);
      return new_code;
    exception when unique_violation then
      -- extremely unlikely collision: try another code
    end;
  end loop;
end;
$$;
revoke all on function private.new_invite(uuid, text) from public;

-- ---------------------------------------------------------------------------
-- 5. Joining: a family invite needs the right age and the minor's acceptance
-- ---------------------------------------------------------------------------
create or replace function public.join_circle(code text) returns uuid
language plpgsql security definer set search_path = '' as $$
begin
  return public.join_family_circle(code, false);
end;
$$;

-- accepted: the minor saw and accepted "Te estás uniendo a un círculo familiar".
-- A family invite without it raises family_consent_needed (with the role in the hint), so the
-- app shows that screen and calls again with accepted = true.
create function public.join_family_circle(code text, accepted boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  invite public.circle_invites%rowtype;
  circle_conversation uuid;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  -- 10 wrong codes in 15 minutes locks joining for the rest of that window.
  if (
    select count(*) from private.join_attempts a
    where a.user_id = uid and a.attempted_at > now() - interval '15 minutes'
  ) >= 10 then
    raise exception 'too_many_attempts' using errcode = 'P0001',
      hint = 'Demasiados intentos. Espera 15 minutos.';
  end if;

  select * into invite from public.circle_invites i
  where i.code = upper(regexp_replace(join_family_circle.code, '\s', '', 'g'))
  for update;

  if not found or invite.used_at is not null or invite.expires_at <= now() then
    delete from private.join_attempts a
      where a.user_id = uid and a.attempted_at < now() - interval '1 day';
    insert into private.join_attempts (user_id) values (uid);
    return null; -- invalid_invite
  end if;

  if exists (
    select 1 from public.circle_members where circle_id = invite.circle_id and user_id = uid
  ) then
    return invite.circle_id; -- already a member: do not burn the code
  end if;

  if invite.family_role = 'child' and not private.is_minor(uid) then
    raise exception 'family_child_must_be_minor' using errcode = '42501';
  end if;
  if invite.family_role = 'guardian' and not private.is_known_adult(uid) then
    raise exception 'family_guardian_must_be_adult' using errcode = '42501';
  end if;
  -- A block between the minor and a guardian would hide the location silently: refuse.
  if invite.family_role is not null and exists (
    select 1 from public.circle_members m
    where m.circle_id = invite.circle_id and m.family_role is not null
      and m.family_role <> invite.family_role
      and private.is_blocked_between(uid, m.user_id)
  ) then
    raise exception 'family_blocked' using errcode = '42501';
  end if;
  if invite.family_role is not null and not accepted then
    raise exception 'family_consent_needed' using errcode = 'P0001', hint = invite.family_role;
  end if;

  update public.circle_invites set used_by = uid, used_at = now() where id = invite.id;
  insert into public.circle_members (circle_id, user_id, role, family_role, family_consent_at)
    values (invite.circle_id, uid,
            case when invite.family_role = 'guardian' then 'admin' else 'member' end,
            invite.family_role,
            case when invite.family_role is not null then now() end);

  select id into circle_conversation from public.conversations where circle_id = invite.circle_id;
  insert into public.conversation_members (conversation_id, user_id)
    values (circle_conversation, uid)
    on conflict do nothing;

  return invite.circle_id;
end;
$$;
revoke all on function public.join_family_circle(text, boolean) from public, anon;
grant execute on function public.join_family_circle(text, boolean) to authenticated;

-- Admin roles in a family circle follow the family role: no promoting a minor.
create or replace function public.set_circle_admin(circle uuid, member uuid, make_admin boolean)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_circle_owner(circle) then
    raise exception 'not_owner' using errcode = '42501';
  end if;
  if (select kind from public.circles where id = circle) = 'family' then
    raise exception 'family_roles_fixed' using errcode = '22023';
  end if;
  if member = auth.uid() then
    raise exception 'owner_stays_admin' using errcode = '22023';
  end if;
  update public.circle_members
    set role = case when make_admin then 'admin' else 'member' end
    where circle_id = circle and user_id = member;
  if not found then
    raise exception 'not_a_member' using errcode = 'P0002';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. What a minor cannot do
-- ---------------------------------------------------------------------------
-- Leave the family circle (guardians may still remove them).
drop policy circle_members_delete on public.circle_members;
create policy circle_members_delete on public.circle_members for delete to authenticated
  using (
    (user_id = (select auth.uid()) and not private.is_family_child_in(circle_id, user_id))
    or private.is_circle_owner(circle_id)
    or (role = 'member' and private.is_circle_admin(circle_id))
  );

create or replace function public.leave_circle(circle uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.is_family_child_in(circle, auth.uid()) then
    raise exception 'family_child_cannot_leave' using errcode = '42501';
  end if;
  delete from public.circle_members where circle_id = circle and user_id = auth.uid();
end;
$$;

-- Pause for everyone.
create function private.guard_family_pause() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.sharing_paused_until is not null and new.sharing_paused_until > now()
     and new.sharing_paused_until is distinct from old.sharing_paused_until
     and auth.uid() = new.id and private.is_family_child(new.id) then
    raise exception 'family_pause_locked' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function private.guard_family_pause() from public;
create trigger profiles_guard_family_pause
  before update of sharing_paused_until on public.profiles
  for each row execute function private.guard_family_pause();

-- Pause in the family circle (only a guardian's approval sets it, see below).
create or replace function public.set_circle_pause(circle uuid, until timestamptz)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
begin
  if until is not null and until <= now() then
    raise exception 'pause_in_past' using errcode = '22023';
  end if;
  if until is not null and private.is_family_child_in(circle, uid) then
    raise exception 'family_pause_locked' using errcode = '42501';
  end if;
  update public.circle_members
  set sharing_paused_until = until
  where circle_id = circle and user_id = uid;
  if not found then
    raise exception 'not_a_member' using errcode = '42501';
  end if;
  update public.profiles set id = id where id = uid;
end;
$$;

-- Hiding from a guardian.
create or replace function public.set_location_hide(viewer uuid, until timestamptz)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
begin
  if viewer is null or viewer = uid then
    raise exception 'invalid_viewer' using errcode = '22023';
  end if;
  if until is null then
    delete from public.location_hides where owner_id = uid and viewer_id = viewer;
  else
    if until <= now() then
      raise exception 'hide_in_past' using errcode = '22023';
    end if;
    if private.is_family_child(uid) and viewer in (select private.guardians_of(uid)) then
      raise exception 'family_hide_locked' using errcode = '42501';
    end if;
    insert into public.location_hides (owner_id, viewer_id, until)
    values (uid, viewer, until)
    on conflict (owner_id, viewer_id) do update set until = excluded.until;
  end if;
  update public.profiles set id = id where id = uid;
end;
$$;

-- Blocking a guardian (or, as a guardian, one's minor) would hide the location too.
create function private.is_family_pair(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (private.is_family_child(a) and b in (select private.guardians_of(a)))
      or (private.is_family_child(b) and a in (select private.guardians_of(b)));
$$;
revoke all on function private.is_family_pair(uuid, uuid) from public;

create or replace function public.block_user(other uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_uid();
begin
  if other is null or other = uid then
    raise exception 'self_block' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = other) then
    raise exception 'not_found' using errcode = '42501';
  end if;
  if private.is_family_pair(uid, other) then
    raise exception 'family_block_locked' using errcode = '42501';
  end if;
  perform private.lock_pair(uid, other);
  insert into public.blocks (blocker_id, blocked_id) values (uid, other) on conflict do nothing;
  delete from public.friendships
    where least(requester_id, addressee_id) = least(uid, other)
      and greatest(requester_id, addressee_id) = greatest(uid, other);
  delete from public.circle_requests
    where (user_id = uid and invited_by = other) or (user_id = other and invited_by = uid);
end;
$$;

-- Friends join a family circle only through a family invite (it carries the role).
create or replace function public.invite_friends_to_circle(circle uuid, members uuid[])
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
  m uuid;
  n integer := 0;
begin
  if not private.is_circle_admin(circle) then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  if (select kind from public.circles where id = circle) = 'family' then
    raise exception 'use_family_invite' using errcode = '22023';
  end if;
  if coalesce(array_length(members, 1), 0) = 0 then
    raise exception 'no_members' using errcode = '22023';
  end if;
  if array_length(members, 1) > 50 then
    raise exception 'too_many_members' using errcode = '22023';
  end if;
  foreach m in array members loop
    if not private.are_friends(uid, m) or private.is_blocked_between(uid, m) then
      raise exception 'not_friend' using errcode = '42501';
    end if;
    if exists (select 1 from public.circle_members where circle_id = circle and user_id = m) then
      continue;
    end if;
    insert into public.circle_requests (circle_id, user_id, invited_by)
      values (circle, m, uid) on conflict (circle_id, user_id) do nothing;
    if found then n := n + 1; end if;
  end loop;
  return n;
end;
$$;

-- A hide set before joining no longer applies to guardians.
create or replace function private.hidden_from_me() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select h.owner_id from public.location_hides h
  where h.viewer_id = auth.uid() and h.until > now()
    and not (h.owner_id in (select private.my_family_children())
             and private.is_family_child(h.owner_id));
$$;

-- ---------------------------------------------------------------------------
-- 7. Pause requests: the minor asks, a guardian decides
-- ---------------------------------------------------------------------------
create table public.family_pause_requests (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles on delete cascade,
  child_id uuid not null references public.profiles on delete cascade,
  minutes integer not null check (minutes in (30, 60, 120)),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  decided_by uuid references public.profiles on delete set null,
  decided_at timestamptz
);
create index family_pause_requests_circle_idx on public.family_pause_requests (circle_id, created_at desc);
alter table public.family_pause_requests enable row level security;

create policy family_pause_requests_select on public.family_pause_requests for select to authenticated
  using (
    child_id = (select auth.uid())
    or exists (
      select 1 from public.circle_members g
      where g.circle_id = family_pause_requests.circle_id
        and g.user_id = (select auth.uid()) and g.family_role = 'guardian'
    )
  );
grant select on public.family_pause_requests to authenticated;

create function public.request_family_pause(circle uuid, minutes integer) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
  req uuid;
begin
  if not private.is_family_child_in(circle, uid) then
    raise exception 'not_family_child' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.family_pause_requests
    where circle_id = circle and child_id = uid and status = 'pending'
      and created_at > now() - interval '1 hour'
  ) then
    raise exception 'pause_request_pending' using errcode = 'P0001';
  end if;
  insert into public.family_pause_requests (circle_id, child_id, minutes)
    values (circle, uid, minutes) returning id into req;
  perform private.notify_guardians(uid,
    private.first_name(uid) || ' pide pausar su ubicación ' ||
      case minutes when 30 then '30 minutos' when 60 then '1 hora' else '2 horas' end,
    'presence://family/requests');
  return req;
end;
$$;
revoke all on function public.request_family_pause(uuid, integer) from public, anon;
grant execute on function public.request_family_pause(uuid, integer) to authenticated;

create function public.decide_family_pause(request uuid, approve boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
  r public.family_pause_requests%rowtype;
begin
  select * into r from public.family_pause_requests where id = request for update;
  if not found or not exists (
    select 1 from public.circle_members
    where circle_id = r.circle_id and user_id = uid and family_role = 'guardian'
  ) then
    raise exception 'not_guardian' using errcode = '42501';
  end if;
  if r.status <> 'pending' then
    return; -- another guardian already answered
  end if;
  update public.family_pause_requests
    set status = case when approve then 'approved' else 'rejected' end,
        decided_by = uid, decided_at = now()
    where id = request;
  if approve then
    update public.circle_members
      set sharing_paused_until = now() + make_interval(mins => r.minutes)
      where circle_id = r.circle_id and user_id = r.child_id;
    update public.profiles set id = id where id = r.child_id;
  end if;
  perform private.notify_user(r.child_id, 'Presence · Familia',
    case when approve then 'Tus tutores aprobaron tu pausa'
         else 'Tus tutores no aprobaron tu pausa' end,
    'presence://');
end;
$$;
revoke all on function public.decide_family_pause(uuid, boolean) from public, anon;
grant execute on function public.decide_family_pause(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- 8. What guardians see: 30 days of history
-- ---------------------------------------------------------------------------
drop policy location_history_select on public.location_history;
create policy location_history_select on public.location_history for select to authenticated
  using (
    user_id = (select auth.uid())
    or (user_id in (select private.my_family_children())
        and private.is_family_child(user_id)
        and recorded_at > now() - interval '30 days')
  );

-- The minor cannot erase what guardians read (the account deletion still erases it all).
drop policy location_history_delete on public.location_history;
create policy location_history_delete on public.location_history for delete to authenticated
  using (user_id = (select auth.uid()) and not private.is_family_child(user_id));

-- History is kept 7 days, or 30 for minors in a family circle.
create or replace function private.purge_old_data() returns void
language sql security definer set search_path = '' as $$
  delete from public.location_history h
    where h.recorded_at < now() - interval '30 days'
       or (h.recorded_at < now() - interval '7 days'
           and not exists (select 1 from public.circle_members m
                           where m.user_id = h.user_id and m.family_role = 'child'));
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
  delete from public.family_pause_requests where created_at < now() - interval '30 days';
$$;
revoke all on function private.purge_old_data() from public, authenticated;

-- ---------------------------------------------------------------------------
-- 9. Notices to guardians
-- ---------------------------------------------------------------------------
-- A permission turned off (the app saves profiles.permission_status).
create function private.after_permission_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if private.is_family_child(new.id) and exists (
       select 1 from unnest(array['location_foreground', 'location_background',
                                  'location_precise', 'notifications', 'battery']) k
       where coalesce(old.permission_status ->> k, '') = 'granted'
         and coalesce(new.permission_status ->> k, '') <> 'granted'
     ) then
    perform private.notify_guardians(new.id,
      private.first_name(new.id) || ' quitó un permiso de la app',
      'presence://');
  end if;
  return null;
end;
$$;
revoke all on function private.after_permission_change() from public;
create trigger profiles_family_permission
  after update of permission_status on public.profiles
  for each row execute function private.after_permission_change();

-- No location for 30 minutes (phone off, GPS off, no battery or no signal).
create table private.family_alerts (
  child_id uuid primary key references public.profiles on delete cascade,
  location_at timestamptz not null,
  sent_at timestamptz not null default now()
);

create function private.check_family() returns void
language plpgsql security definer set search_path = '' as $$
declare
  k record;
begin
  for k in
    select distinct m.user_id as child, l.recorded_at, l.battery_level
    from public.circle_members m
    join public.live_locations l on l.user_id = m.user_id
    where m.family_role = 'child'
      and private.is_family_child_in(m.circle_id, m.user_id)
      -- not during a pause a guardian approved
      and (m.sharing_paused_until is null or m.sharing_paused_until <= now())
      and l.recorded_at < now() - interval '30 minutes'
      and l.recorded_at > now() - interval '2 days'
      and not exists (select 1 from private.family_alerts a
                      where a.child_id = m.user_id and a.location_at >= l.recorded_at)
  loop
    perform private.notify_guardians(k.child,
      case when k.battery_level is not null and k.battery_level <= 0.05
        then private.first_name(k.child) || ' se quedó sin batería'
        else private.first_name(k.child) ||
             ' no envía su ubicación desde hace más de 30 minutos'
      end,
      'presence://');
    insert into private.family_alerts (child_id, location_at) values (k.child, k.recorded_at)
      on conflict (child_id) do update set location_at = excluded.location_at, sent_at = now();
  end loop;
end;
$$;
revoke all on function private.check_family() from public;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('presence-family', '*/5 * * * *', 'select private.check_family()');
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 10. A family circle without guardians closes (a minor is never left restricted alone)
-- ---------------------------------------------------------------------------
create function private.after_family_member_deleted() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.family_role = 'guardian'
     and exists (select 1 from public.circles where id = old.circle_id and kind = 'family')
     and not private.has_guardian(old.circle_id) then
    delete from public.circles where id = old.circle_id;
  end if;
  return old;
end;
$$;
revoke all on function private.after_family_member_deleted() from public;
create trigger circle_members_z_family_after_delete
  after delete on public.circle_members
  for each row execute function private.after_family_member_deleted();

-- The app reads its own family role and the minors' state.
create function public.my_family() returns table (
  circle_id uuid, family_role text, restricted boolean
)
language sql stable security definer set search_path = '' as $$
  select m.circle_id, m.family_role,
         m.family_role = 'child' and private.is_family_child_in(m.circle_id, m.user_id)
  from public.circle_members m
  where m.user_id = auth.uid() and m.family_role is not null;
$$;
revoke all on function public.my_family() from public, anon;
grant execute on function public.my_family() to authenticated;
