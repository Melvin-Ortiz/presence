-- Social, phase 1: friendships, blocks, privacy settings, presence and circle invitations
-- sent to friends (docs/SOCIAL.md). Circles and invite codes work exactly as before.
--
-- Every write goes through a security-definer RPC that checks the rules (no self requests,
-- no duplicates, daily limit, cooldown after a rejection, blocks, the addressee's request
-- policy). Clients can only read their own rows; RLS is in this same migration.

-- ---------------------------------------------------------------------------------------------
-- 1. Privacy settings (one row per person, created with the profile)
-- ---------------------------------------------------------------------------------------------
create table public.privacy_settings (
  user_id uuid primary key references public.profiles on delete cascade,
  -- Who may send me friend requests.
  request_policy text not null default 'everyone'
    check (request_policy in ('everyone', 'friends_of_friends', 'nobody')),
  -- Who may start or continue a private chat with me (enforced from phase 2).
  message_policy text not null default 'friends'
    check (message_policy in ('everyone', 'friends', 'nobody')),
  -- Show "en línea / activo hace..." to friends. Reciprocal: hiding it hides theirs too.
  show_presence boolean not null default true,
  -- Appear in user search (phase 3). Off by default.
  discoverable boolean not null default false,
  -- Who sees my photo and bio outside friends and circles (phase 3).
  profile_visibility text not null default 'friends'
    check (profile_visibility in ('public', 'friends', 'private')),
  updated_at timestamptz not null default now()
);

alter table public.privacy_settings enable row level security;
create policy privacy_settings_select on public.privacy_settings for select to authenticated
  using (user_id = (select auth.uid()));
create policy privacy_settings_update on public.privacy_settings for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.privacy_settings from anon, authenticated;
grant select on public.privacy_settings to authenticated;
grant update (request_policy, message_policy, show_presence, discoverable, profile_visibility)
  on public.privacy_settings to authenticated;

create function private.touch_privacy_settings() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
create trigger privacy_settings_touch before update on public.privacy_settings
  for each row execute function private.touch_privacy_settings();

create function private.create_privacy_settings() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.privacy_settings (user_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;
create trigger profiles_create_privacy after insert on public.profiles
  for each row execute function private.create_privacy_settings();

insert into public.privacy_settings (user_id) select id from public.profiles
  on conflict do nothing;

-- ---------------------------------------------------------------------------------------------
-- 2. Presence: when the app was last open (friends see it as "en línea" or "activo hace...")
-- ---------------------------------------------------------------------------------------------
alter table public.profiles add column last_seen_at timestamptz;

-- ---------------------------------------------------------------------------------------------
-- 3. Friendships. One row per pair, whoever asked first. A rejected row stays to enforce the
--    cooldown; cancelling or removing a friend deletes it.
-- ---------------------------------------------------------------------------------------------
create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles on delete cascade,
  addressee_id uuid not null references public.profiles on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  -- Push notifications are sent once (notify-social claims these).
  request_notified_at timestamptz,
  accept_notified_at timestamptz,
  check (requester_id <> addressee_id)
);
create unique index friendships_pair_key on public.friendships
  (least(requester_id, addressee_id), greatest(requester_id, addressee_id));
create index friendships_addressee_idx on public.friendships (addressee_id, status);
create index friendships_requester_idx on public.friendships (requester_id, status);

alter table public.friendships enable row level security;
create policy friendships_select on public.friendships for select to authenticated
  using ((select auth.uid()) in (requester_id, addressee_id));
revoke all on public.friendships from anon, authenticated;
grant select on public.friendships to authenticated;

-- Every request sent, for the daily limit (cancel + resend still counts). Purged after a day.
create table private.friend_request_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles on delete cascade,
  sent_at timestamptz not null default now()
);
create index friend_request_log_user_idx on private.friend_request_log (user_id, sent_at);

-- ---------------------------------------------------------------------------------------------
-- 4. Blocks
-- ---------------------------------------------------------------------------------------------
create table public.blocks (
  blocker_id uuid not null references public.profiles on delete cascade,
  blocked_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index blocks_blocked_idx on public.blocks (blocked_id);

alter table public.blocks enable row level security;
-- I see whom I blocked; nobody learns who blocked them.
create policy blocks_select on public.blocks for select to authenticated
  using (blocker_id = (select auth.uid()));
revoke all on public.blocks from anon, authenticated;
grant select on public.blocks to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 5. Circle invitations sent to friends. Being added to a circle shares your location, so a
--    friend is invited and joins only after accepting. Invite codes keep working as before.
-- ---------------------------------------------------------------------------------------------
create table public.circle_requests (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  invited_by uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  notified_at timestamptz,
  unique (circle_id, user_id)
);
create index circle_requests_user_idx on public.circle_requests (user_id);
create index circle_requests_invited_by_idx on public.circle_requests (invited_by);

alter table public.circle_requests enable row level security;
create policy circle_requests_select on public.circle_requests for select to authenticated
  using (user_id = (select auth.uid()) or private.is_circle_admin(circle_id));
revoke all on public.circle_requests from anon, authenticated;
grant select on public.circle_requests to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 6. Helpers (security definer: RLS on these tables would otherwise recurse)
-- ---------------------------------------------------------------------------------------------
create function private.my_friends() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select case when requester_id = auth.uid() then addressee_id else requester_id end
  from public.friendships
  where status = 'accepted' and auth.uid() in (requester_id, addressee_id);
$$;

create function private.are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.friendships
    where status = 'accepted'
      and least(requester_id, addressee_id) = least(a, b)
      and greatest(requester_id, addressee_id) = greatest(a, b)
  );
$$;

create function private.is_blocked_between(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;

-- Everyone I blocked or who blocked me.
create function private.my_block_set() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select blocked_id from public.blocks where blocker_id = auth.uid()
  union
  select blocker_id from public.blocks where blocked_id = auth.uid();
$$;

create function private.share_circle(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.circle_members x
    join public.circle_members y using (circle_id)
    where x.user_id = a and y.user_id = b
  );
$$;

create function private.have_mutual_friend(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  with fa as (
    select case when requester_id = a then addressee_id else requester_id end as f
    from public.friendships where status = 'accepted' and a in (requester_id, addressee_id)
  ), fb as (
    select case when requester_id = b then addressee_id else requester_id end as f
    from public.friendships where status = 'accepted' and b in (requester_id, addressee_id)
  )
  select exists (select 1 from fa join fb using (f));
$$;

create function private.request_policy_of(u uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select request_policy from public.privacy_settings where user_id = u),
                  'everyone');
$$;

create function private.shows_presence(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select show_presence from public.privacy_settings where user_id = u), true);
$$;

revoke all on function private.my_friends() from public;
revoke all on function private.are_friends(uuid, uuid) from public;
revoke all on function private.is_blocked_between(uuid, uuid) from public;
revoke all on function private.my_block_set() from public;
revoke all on function private.share_circle(uuid, uuid) from public;
revoke all on function private.have_mutual_friend(uuid, uuid) from public;
revoke all on function private.request_policy_of(uuid) from public;
revoke all on function private.shows_presence(uuid) from public;
grant execute on function private.my_friends() to authenticated;
grant execute on function private.my_block_set() to authenticated;
revoke all on function private.touch_privacy_settings() from public;
revoke all on function private.create_privacy_settings() from public;

-- ---------------------------------------------------------------------------------------------
-- 7. Visibility changes
-- ---------------------------------------------------------------------------------------------
-- Friends see each other's profile (name, photo, status), like circle mates do.
drop policy profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or id in (select private.my_circle_mates())
    or id in (select private.my_friends())
  );

-- A block hides your live location from that person even inside a shared circle.
drop policy live_locations_select on public.live_locations;
create policy live_locations_select on public.live_locations for select to authenticated
  using (
    user_id = (select auth.uid())
    or (
      user_id in (select private.my_circle_mates())
      and private.is_sharing(user_id)
      and user_id not in (select private.my_block_set())
    )
  );

-- ---------------------------------------------------------------------------------------------
-- 8. RPCs
-- ---------------------------------------------------------------------------------------------
create function private.require_uid() returns uuid
language plpgsql stable set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  return uid;
end;
$$;
revoke all on function private.require_uid() from public;
grant execute on function private.require_uid() to authenticated;

-- Serializes everything that touches one pair (two people tapping "Agregar" at once).
create function private.lock_pair(a uuid, b uuid) returns void
language sql set search_path = '' as $$
  select pg_advisory_xact_lock(hashtextextended(least(a, b)::text || greatest(a, b)::text, 7));
$$;
revoke all on function private.lock_pair(uuid, uuid) from public;

-- Returns {status: 'pending' | 'accepted', id}. Errors (errcode 42501 / 22023 / 54000):
-- self_request, not_found (also when blocked, so a block is never revealed), already_friends,
-- requests_closed, cooldown, daily_limit, too_many_pending.
create function public.send_friend_request(target uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
  row public.friendships;
  existing boolean;
  policy text;
begin
  if target is null or target = uid then
    raise exception 'self_request' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = target)
     or private.is_blocked_between(uid, target) then
    raise exception 'not_found' using errcode = '42501';
  end if;

  perform private.lock_pair(uid, target);
  select * into row from public.friendships
    where least(requester_id, addressee_id) = least(uid, target)
      and greatest(requester_id, addressee_id) = greatest(uid, target)
    for update;
  existing := found;

  if existing and row.status = 'accepted' then
    raise exception 'already_friends' using errcode = '22023';
  end if;
  if existing and row.status = 'pending' and row.requester_id = uid then
    return jsonb_build_object('status', 'pending', 'id', row.id); -- idempotent
  end if;
  if existing and row.status = 'pending' then
    -- They had already asked me: crossing requests become a friendship.
    update public.friendships set status = 'accepted', responded_at = now()
      where id = row.id;
    return jsonb_build_object('status', 'accepted', 'id', row.id);
  end if;

  policy := private.request_policy_of(target);
  if policy = 'nobody'
     or (policy = 'friends_of_friends'
         and not private.have_mutual_friend(uid, target)
         and not private.share_circle(uid, target)) then
    raise exception 'requests_closed' using errcode = '42501';
  end if;
  if existing and row.status = 'rejected' and row.requester_id = uid
     and row.responded_at > now() - interval '7 days' then
    raise exception 'cooldown' using errcode = '54000';
  end if;
  if (select count(*) from private.friend_request_log
      where user_id = uid and sent_at > now() - interval '1 day') >= 30 then
    raise exception 'daily_limit' using errcode = '54000';
  end if;
  if (select count(*) from public.friendships
      where requester_id = uid and status = 'pending') >= 100 then
    raise exception 'too_many_pending' using errcode = '54000';
  end if;

  insert into private.friend_request_log (user_id) values (uid);
  if existing then
    update public.friendships
      set requester_id = uid, addressee_id = target, status = 'pending',
          created_at = now(), responded_at = null,
          request_notified_at = null, accept_notified_at = null
      where id = row.id;
    return jsonb_build_object('status', 'pending', 'id', row.id);
  end if;
  insert into public.friendships (requester_id, addressee_id)
    values (uid, target) returning * into row;
  return jsonb_build_object('status', 'pending', 'id', row.id);
end;
$$;

-- The addressee accepts or rejects. The requester is not told about a rejection.
create function public.respond_friend_request(request uuid, accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
  row public.friendships;
begin
  select * into row from public.friendships where id = request;
  if not found or row.addressee_id <> uid then
    raise exception 'request_not_found' using errcode = '42501';
  end if;
  perform private.lock_pair(row.requester_id, row.addressee_id);
  select * into row from public.friendships where id = request for update;
  if not found or row.status <> 'pending' or row.addressee_id <> uid then
    raise exception 'not_pending' using errcode = '22023';
  end if;
  update public.friendships
    set status = case when accept then 'accepted' else 'rejected' end, responded_at = now()
    where id = request;
end;
$$;

create function public.cancel_friend_request(request uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_uid();
begin
  delete from public.friendships
    where id = request and requester_id = uid and status = 'pending';
  if not found then
    raise exception 'not_pending' using errcode = '22023';
  end if;
end;
$$;

-- Ends a friendship. Shared circles are not touched.
create function public.remove_friend(other uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_uid();
begin
  perform private.lock_pair(uid, other);
  delete from public.friendships
    where status = 'accepted'
      and least(requester_id, addressee_id) = least(uid, other)
      and greatest(requester_id, addressee_id) = greatest(uid, other);
end;
$$;

-- Blocking ends any friendship or request and withdraws circle invitations between the two.
create function public.block_user(other uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_uid();
begin
  if other is null or other = uid then
    raise exception 'self_block' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = other) then
    raise exception 'not_found' using errcode = '42501';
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

create function public.unblock_user(other uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_uid();
begin
  delete from public.blocks where blocker_id = uid and blocked_id = other;
end;
$$;

-- My relationship with someone: none | friends | outgoing | incoming | blocked (I blocked
-- them). Someone who blocked me reads as 'none'.
create function public.relationship_with(other uuid)
returns table (state text, request_id uuid)
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
  row public.friendships;
begin
  if exists (select 1 from public.blocks where blocker_id = uid and blocked_id = other) then
    return query select 'blocked'::text, null::uuid;
    return;
  end if;
  select * into row from public.friendships
    where least(requester_id, addressee_id) = least(uid, other)
      and greatest(requester_id, addressee_id) = greatest(uid, other);
  if not found or row.status = 'rejected'
     or private.is_blocked_between(uid, other) then
    return query select 'none'::text, null::uuid;
  elsif row.status = 'accepted' then
    return query select 'friends'::text, row.id;
  elsif row.requester_id = uid then
    return query select 'outgoing'::text, row.id;
  else
    return query select 'incoming'::text, row.id;
  end if;
end;
$$;

-- My friends with their presence. Presence is null when either side hides it.
create function public.list_friends()
returns table (
  user_id uuid,
  display_name text,
  avatar_url text,
  avatar_emoji text,
  color text,
  status_text text,
  last_seen_at timestamptz,
  friends_since timestamptz
)
language sql stable security definer set search_path = '' as $$
  select p.id, p.display_name, p.avatar_url, p.avatar_emoji, p.color, p.status_text,
    case when private.shows_presence(auth.uid()) and private.shows_presence(p.id)
         then p.last_seen_at end,
    f.responded_at
  from public.friendships f
  join public.profiles p
    on p.id = case when f.requester_id = auth.uid() then f.addressee_id else f.requester_id end
  where f.status = 'accepted' and auth.uid() in (f.requester_id, f.addressee_id)
  order by p.display_name;
$$;

-- Pending requests in both directions, with the other person's basic card (they are not
-- friends yet, so RLS on profiles would hide them).
create function public.list_friend_requests()
returns table (
  id uuid,
  direction text,
  user_id uuid,
  display_name text,
  avatar_url text,
  avatar_emoji text,
  color text,
  created_at timestamptz,
  mutual_friends integer
)
language sql stable security definer set search_path = '' as $$
  select f.id,
    case when f.addressee_id = auth.uid() then 'incoming' else 'outgoing' end,
    p.id, p.display_name, p.avatar_url, p.avatar_emoji, p.color, f.created_at,
    (select count(*)::int from private.my_friends() mf
      where private.are_friends(mf, p.id))
  from public.friendships f
  join public.profiles p
    on p.id = case when f.requester_id = auth.uid() then f.addressee_id else f.requester_id end
  where f.status = 'pending' and auth.uid() in (f.requester_id, f.addressee_id)
    and not private.is_blocked_between(f.requester_id, f.addressee_id)
  order by f.created_at desc;
$$;

-- People I blocked, with their name (a blocked stranger's profile is not readable by RLS).
create function public.list_blocked()
returns table (
  user_id uuid,
  display_name text,
  avatar_url text,
  avatar_emoji text,
  color text,
  blocked_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select p.id, p.display_name, p.avatar_url, p.avatar_emoji, p.color, b.created_at
  from public.blocks b
  join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = auth.uid()
  order by b.created_at desc;
$$;

-- Called when the app comes to the foreground; at most one write every 2 minutes.
create function public.touch_presence() returns void
language sql security definer set search_path = '' as $$
  update public.profiles set last_seen_at = now()
  where id = auth.uid() and (last_seen_at is null or last_seen_at < now() - interval '2 minutes');
$$;

-- Circle admins invite friends; the friend joins only after accepting.
create function public.invite_friends_to_circle(circle uuid, members uuid[]) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
  m uuid;
  n integer := 0;
begin
  if not private.is_circle_admin(circle) then
    raise exception 'not_admin' using errcode = '42501';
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

-- Creates a circle and invites the chosen friends to it in one step.
create function public.create_circle_with_friends(name text, members uuid[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare c uuid;
begin
  c := public.create_circle(name);
  if coalesce(array_length(members, 1), 0) > 0 then
    perform public.invite_friends_to_circle(c, members);
  end if;
  return c;
end;
$$;

-- Accept joins the circle (and its chat, like an invite code does); decline just removes it.
create function public.respond_circle_request(request uuid, accept boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
  req public.circle_requests;
begin
  delete from public.circle_requests where id = request and user_id = uid returning * into req;
  if not found then
    raise exception 'request_not_found' using errcode = '42501';
  end if;
  if not accept then
    return null;
  end if;
  if private.is_blocked_between(uid, req.invited_by) then
    raise exception 'request_not_found' using errcode = '42501';
  end if;
  insert into public.circle_members (circle_id, user_id, role)
    values (req.circle_id, uid, 'member') on conflict do nothing;
  insert into public.conversation_members (conversation_id, user_id)
    select id, uid from public.conversations where circle_id = req.circle_id
    on conflict do nothing;
  return req.circle_id;
end;
$$;

-- An admin withdraws a pending invitation.
create function public.cancel_circle_request(request uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_uid();
begin
  delete from public.circle_requests r
    where r.id = request and private.is_circle_admin(r.circle_id);
end;
$$;

-- Invitations waiting for me, with the circle name and who invited me (I can't read the
-- circle yet: RLS only shows circles I belong to).
create function public.list_circle_requests()
returns table (
  id uuid,
  circle_id uuid,
  circle_name text,
  member_count integer,
  invited_by uuid,
  inviter_name text,
  created_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select r.id, r.circle_id, c.name,
    (select count(*)::int from public.circle_members m where m.circle_id = r.circle_id),
    r.invited_by, p.display_name, r.created_at
  from public.circle_requests r
  join public.circles c on c.id = r.circle_id
  join public.profiles p on p.id = r.invited_by
  where r.user_id = auth.uid()
  order by r.created_at desc;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'public.send_friend_request(uuid)',
    'public.respond_friend_request(uuid, boolean)',
    'public.cancel_friend_request(uuid)',
    'public.remove_friend(uuid)',
    'public.block_user(uuid)',
    'public.unblock_user(uuid)',
    'public.relationship_with(uuid)',
    'public.list_friends()',
    'public.list_friend_requests()',
    'public.list_blocked()',
    'public.touch_presence()',
    'public.invite_friends_to_circle(uuid, uuid[])',
    'public.create_circle_with_friends(text, uuid[])',
    'public.respond_circle_request(uuid, boolean)',
    'public.cancel_circle_request(uuid)',
    'public.list_circle_requests()'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 9. Realtime: the friends screen and the map badge update live
-- ---------------------------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.friendships, public.circle_requests;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 10. The daily purge also drops old request logs, rejections and stale invitations
-- ---------------------------------------------------------------------------------------------
create or replace function private.purge_old_data() returns void
language sql security definer set search_path = '' as $$
  delete from public.location_history where recorded_at < now() - interval '7 days';
  delete from public.circle_invites where expires_at < now() - interval '1 day';
  delete from private.join_attempts where attempted_at < now() - interval '1 day';
  delete from private.friend_request_log where sent_at < now() - interval '1 day';
  -- A rejection only matters for the 7-day cooldown.
  delete from public.friendships
    where status = 'rejected' and responded_at < now() - interval '7 days';
  -- Circle invitations nobody answered in 30 days.
  delete from public.circle_requests where created_at < now() - interval '30 days';
$$;
revoke all on function private.purge_old_data() from public, authenticated;
