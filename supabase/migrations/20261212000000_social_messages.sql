-- Social network, phase 2: private messages (docs/SOCIAL.md).
--
-- Who can send you a direct message, enforced here (messages_insert), not in the app:
--   * nobody, if either of you blocked the other;
--   * nobody, if your message_policy is 'nobody' (group and circle chats are not affected);
--   * friends and circle mates, with message_policy 'friends' (the default) or 'everyone';
--   * anyone else only with 'everyone', and then as a message request: up to 3 text messages
--     (no photos, voice notes or locations) until you accept. Replying accepts the request.
-- A declined request stays closed: the sender cannot open a new one.

-- ---------------------------------------------------------------------------------------------
-- 1. Message requests on direct chats
-- ---------------------------------------------------------------------------------------------
alter table public.conversations
  add column request_state text check (request_state in ('pending', 'accepted', 'declined')),
  add column request_by uuid references public.profiles (id) on delete cascade,
  add constraint conversations_request_check check (
    (request_state is null and request_by is null)
    or (kind = 'direct' and request_state is not null and request_by is not null)
  );

create index conversations_request_by_idx on public.conversations (request_by)
  where request_by is not null;

-- Daily limit on new message requests (anti-spam), read only by the functions below.
create table private.message_request_log (
  user_id uuid not null references public.profiles (id) on delete cascade,
  sent_at timestamptz not null default now()
);
create index message_request_log_user_idx on private.message_request_log (user_id, sent_at);

-- ---------------------------------------------------------------------------------------------
-- 2. Helpers
-- ---------------------------------------------------------------------------------------------
create function private.message_policy_of(u uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select message_policy from public.privacy_settings where user_id = u),
                  'friends');
$$;

-- What `sender` may do to start a direct chat with `recipient`:
--   'blocked' | 'closed' | 'allowed' (friends or circle mates) | 'request'.
create function private.message_permission(sender uuid, recipient uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when sender = recipient then 'closed'
    when private.is_blocked_between(sender, recipient) then 'blocked'
    when private.message_policy_of(recipient) = 'nobody' then 'closed'
    when private.are_friends(sender, recipient) or private.share_circle(sender, recipient)
      then 'allowed'
    when private.message_policy_of(recipient) = 'everyone' then 'request'
    else 'closed'
  end;
$$;

-- The other member of a direct chat (null for groups and circle chats).
create function private.direct_peer(conversation uuid, me uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select
    case when split_part(c.direct_key, ':', 1)::uuid = me
      then split_part(c.direct_key, ':', 2)::uuid
      else split_part(c.direct_key, ':', 1)::uuid end
  from public.conversations c
  where c.id = conversation and c.kind = 'direct';
$$;

-- Can `me` post a message of `kind` in `conversation` right now? Membership is checked by the
-- policy itself; this adds the social rules for direct chats.
create function private.can_post(conversation uuid, me uuid, kind text) returns boolean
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
  if c.ckind <> 'direct' then
    return true;
  end if;
  peer := private.direct_peer(conversation, me);
  perm := private.message_permission(me, peer);
  if perm in ('blocked', 'closed') then
    -- The recipient of a pending request may always answer it (unless blocked), whatever the
    -- sender's message_policy: replying is how they accept.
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

-- People I share a direct chat with: their name and photo show in the chat even when they
-- are neither friends nor circle mates (a message request).
create function private.my_direct_peers() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select other.user_id
  from public.conversation_members me
  join public.conversations c on c.id = me.conversation_id and c.kind = 'direct'
  join public.conversation_members other
    on other.conversation_id = c.id and other.user_id <> me.user_id
  where me.user_id = auth.uid();
$$;

revoke all on function private.message_policy_of(uuid) from public;
revoke all on function private.message_permission(uuid, uuid) from public;
revoke all on function private.direct_peer(uuid, uuid) from public;
revoke all on function private.can_post(uuid, uuid, text) from public;
revoke all on function private.my_direct_peers() from public;
grant execute on function private.can_post(uuid, uuid, text) to authenticated;
grant execute on function private.my_direct_peers() to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 3. Policies
-- ---------------------------------------------------------------------------------------------
drop policy messages_insert on public.messages;
create policy messages_insert on public.messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and conversation_id in (select private.my_conversations())
    and private.can_post(conversation_id, (select auth.uid()), kind)
  );

drop policy profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or id in (select private.my_circle_mates())
    or id in (select private.my_friends())
    or id in (select private.my_direct_peers())
  );

-- Replying to a request accepts it. Runs after the policy allowed the insert.
create function private.accept_request_on_reply() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.conversations
    set request_state = 'accepted'
    where id = new.conversation_id
      and request_state = 'pending'
      and request_by <> new.sender_id;
  return new;
end;
$$;
revoke all on function private.accept_request_on_reply() from public;

create trigger messages_after_insert_accept_request
  after insert on public.messages
  for each row execute function private.accept_request_on_reply();

-- ---------------------------------------------------------------------------------------------
-- 4. Direct chats and groups
-- ---------------------------------------------------------------------------------------------
-- Opens (or creates) the 1:1 chat with someone. Errors: not_found (unknown or blocked, so a
-- block is never revealed), messages_closed, daily_limit.
create function private.log_message_request(uid uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from private.message_request_log
      where user_id = uid and sent_at > now() - interval '1 day') >= 20 then
    raise exception 'daily_limit' using errcode = '54000';
  end if;
  insert into private.message_request_log (user_id) values (uid);
end;
$$;
revoke all on function private.log_message_request(uuid) from public;

create or replace function public.get_or_create_direct(other uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
  key text;
  conv uuid;
  state text;
  asker uuid;
  perm text;
  member boolean;
begin
  if other is null or other = uid or not exists (select 1 from public.profiles where id = other)
  then
    raise exception 'not_found' using errcode = '42501';
  end if;
  perform private.lock_pair(uid, other);
  perm := private.message_permission(uid, other);
  if perm = 'blocked' then
    raise exception 'not_found' using errcode = '42501';
  end if;

  key := least(uid::text, other::text) || ':' || greatest(uid::text, other::text);
  select id, request_state, request_by into conv, state, asker
    from public.conversations where direct_key = key;

  if conv is not null then
    member := exists (
      select 1 from public.conversation_members where conversation_id = conv and user_id = uid
    );
    if perm = 'allowed' then
      -- Friends or circle mates: any earlier request no longer matters.
      update public.conversations set request_state = null, request_by = null
        where id = conv and request_state = 'declined';
    elsif state = 'declined' and asker = other then
      -- I declined their request and now write to them: that accepts it after all.
      update public.conversations set request_state = 'accepted' where id = conv;
    elsif state = 'declined' then
      -- My request was declined: I keep my own history, read only.
      if not member then
        raise exception 'messages_closed' using errcode = '42501';
      end if;
      return conv;
    elsif state is null and perm = 'request' then
      -- An old chat from when we shared a circle: writing again is a new request.
      perform private.log_message_request(uid);
      update public.conversations set request_state = 'pending', request_by = uid
        where id = conv;
    elsif state is null then
      if not member then
        raise exception 'messages_closed' using errcode = '42501';
      end if;
      return conv;
    end if;
    insert into public.conversation_members (conversation_id, user_id)
      values (conv, uid), (conv, other)
      on conflict do nothing;
    return conv;
  end if;

  if perm = 'closed' then
    raise exception 'messages_closed' using errcode = '42501';
  end if;
  if perm = 'request' then
    perform private.log_message_request(uid);
  end if;

  insert into public.conversations (kind, direct_key, created_by, request_state, request_by)
    values (
      'direct', key, uid,
      case when perm = 'request' then 'pending' end,
      case when perm = 'request' then uid end
    )
    returning id into conv;
  insert into public.conversation_members (conversation_id, user_id)
    values (conv, uid), (conv, other);
  return conv;
end;
$$;

-- Accept or decline a message request sent to me. Declining removes the chat from my list
-- and the sender cannot write again (nor open a new request).
create function public.respond_message_request(conversation uuid, accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
begin
  if not exists (
    select 1 from public.conversations c
    join public.conversation_members m on m.conversation_id = c.id and m.user_id = uid
    where c.id = conversation and c.request_state = 'pending' and c.request_by <> uid
  ) then
    raise exception 'request_not_found' using errcode = '42501';
  end if;
  update public.conversations
    set request_state = case when accept then 'accepted' else 'declined' end
    where id = conversation;
  if not accept then
    delete from public.conversation_members where conversation_id = conversation and user_id = uid;
  end if;
end;
$$;

-- What the chat screen needs to show the composer or a note instead of it.
--   reason: null (can write) | 'blocked' | 'closed' | 'declined' | 'request_limit'
--           | 'request_text_only'
create function public.direct_chat_status(conversation uuid)
returns table (
  can_post boolean,
  reason text,
  request_state text,
  request_mine boolean,
  sent_in_request integer
)
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
  c record;
  peer uuid;
  perm text;
  sent integer;
begin
  select cv.id, cv.kind, cv.request_state, cv.request_by into c
    from public.conversations cv
    where cv.id = conversation and cv.id in (select private.my_conversations());
  if not found or c.kind <> 'direct' then
    return query select true, null::text, null::text, false, 0;
    return;
  end if;
  peer := private.direct_peer(conversation, uid);
  perm := private.message_permission(uid, peer);
  select count(*)::integer into sent from public.messages m
    where m.conversation_id = conversation and m.sender_id = uid;

  return query select
    private.can_post(conversation, uid, 'text'),
    case
      -- Only the person who blocked learns about the block.
      when exists (select 1 from public.blocks where blocker_id = uid and blocked_id = peer)
        then 'blocked'
      when c.request_state = 'declined' and perm <> 'allowed' then 'declined'
      when private.can_post(conversation, uid, 'text') then
        case when c.request_state = 'pending' and c.request_by = uid then 'request_text_only' end
      when c.request_state = 'pending' and c.request_by = uid and perm = 'request'
        then 'request_limit'
      else 'closed'
    end,
    c.request_state,
    coalesce(c.request_by = uid, false),
    sent;
end;
$$;

-- Same as before, but group members must be friends or circle mates and nobody blocked.
create or replace function public.create_group(title text, members uuid[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
  conv uuid;
  m uuid;
begin
  if char_length(trim(coalesce(title, ''))) not between 1 and 60 then
    raise exception 'invalid_title' using errcode = '22023';
  end if;
  if coalesce(array_length(members, 1), 0) = 0 then
    raise exception 'no_members' using errcode = '22023';
  end if;
  if array_length(members, 1) > 50 then
    raise exception 'too_many_members' using errcode = '22023';
  end if;
  foreach m in array members loop
    if m <> uid and (
      private.is_blocked_between(uid, m)
      or not (private.share_circle(uid, m) or private.are_friends(uid, m))
    ) then
      raise exception 'not_circle_mate' using errcode = '42501';
    end if;
  end loop;

  insert into public.conversations (kind, title, created_by)
    values ('group', trim(title), uid) returning id into conv;
  insert into public.conversation_members (conversation_id, user_id)
    select conv, x from unnest(array_append(members, uid)) as x
    on conflict do nothing;
  return conv;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 5. Losing access to a direct chat
-- ---------------------------------------------------------------------------------------------
-- Before: leaving your last shared circle removed both people from their 1:1 chat. Now the
-- chat stays while they are friends or have an accepted request.
create or replace function private.after_circle_member_deleted_directs() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.conversation_members cm
  using public.conversations c, public.conversation_members other
  where c.id = cm.conversation_id
    and c.kind = 'direct'
    and c.request_state is null
    and other.conversation_id = c.id
    and other.user_id <> cm.user_id
    and (cm.user_id = old.user_id or other.user_id = old.user_id)
    and not private.share_circle(cm.user_id, other.user_id)
    and not private.are_friends(cm.user_id, other.user_id);
  return old;
end;
$$;

-- Ending a friendship does the same when they share no circle either.
create function private.after_friendship_deleted_directs() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.status <> 'accepted' then
    return old;
  end if;
  delete from public.conversation_members cm
  using public.conversations c
  where c.id = cm.conversation_id
    and c.kind = 'direct'
    and c.request_state is null
    and c.direct_key = least(old.requester_id::text, old.addressee_id::text) || ':'
                       || greatest(old.requester_id::text, old.addressee_id::text)
    and not private.share_circle(old.requester_id, old.addressee_id);
  return old;
end;
$$;
revoke all on function private.after_friendship_deleted_directs() from public;

create trigger friendships_after_delete_directs
  after delete on public.friendships
  for each row execute function private.after_friendship_deleted_directs();

-- ---------------------------------------------------------------------------------------------
-- 6. Conversation list with the request state
-- ---------------------------------------------------------------------------------------------
drop function public.list_conversations();
create function public.list_conversations()
returns table (
  id uuid,
  kind text,
  title text,
  circle_id uuid,
  circle_name text,
  last_message_at timestamptz,
  last_body text,
  last_kind text,
  last_sender uuid,
  unread_count bigint,
  member_ids uuid[],
  member_names text[],
  request_state text,
  request_by uuid
)
language sql stable security invoker set search_path = '' as $$
  select
    c.id, c.kind, c.title, c.circle_id, ci.name,
    c.last_message_at,
    lm.body, lm.kind, lm.sender_id,
    (select count(*) from public.messages m
      where m.conversation_id = c.id
        and m.sender_id <> (select auth.uid())
        and m.deleted_at is null
        and (me.last_read_at is null or m.created_at > me.last_read_at)) as unread_count,
    (select array_agg(cm.user_id order by cm.user_id)
       from public.conversation_members cm where cm.conversation_id = c.id),
    (select array_agg(p.display_name order by cm.user_id)
       from public.conversation_members cm
       join public.profiles p on p.id = cm.user_id
      where cm.conversation_id = c.id and cm.user_id <> (select auth.uid())),
    c.request_state,
    c.request_by
  from public.conversations c
  join public.conversation_members me
    on me.conversation_id = c.id and me.user_id = (select auth.uid())
  left join public.circles ci on ci.id = c.circle_id
  left join lateral (
    select m.body, m.kind, m.sender_id from public.messages m
    where m.conversation_id = c.id and m.deleted_at is null
    order by m.created_at desc limit 1
  ) lm on true
  order by c.last_message_at desc nulls last, c.created_at desc;
$$;

revoke execute on function public.list_conversations() from public, anon;
revoke execute on function public.get_or_create_direct(uuid) from public, anon;
revoke execute on function public.create_group(text, uuid[]) from public, anon;
revoke execute on function public.respond_message_request(uuid, boolean) from public, anon;
revoke execute on function public.direct_chat_status(uuid) from public, anon;
grant execute on function public.list_conversations() to authenticated;
grant execute on function public.get_or_create_direct(uuid) to authenticated;
grant execute on function public.create_group(text, uuid[]) to authenticated;
grant execute on function public.respond_message_request(uuid, boolean) to authenticated;
grant execute on function public.direct_chat_status(uuid) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 7. Daily purge: everything from before, plus the message request log
-- ---------------------------------------------------------------------------------------------
create or replace function private.purge_old_data() returns void
language sql security definer set search_path = '' as $$
  delete from public.location_history where recorded_at < now() - interval '7 days';
  delete from public.circle_invites where expires_at < now() - interval '1 day';
  delete from private.join_attempts where attempted_at < now() - interval '1 day';
  delete from private.friend_request_log where sent_at < now() - interval '1 day';
  delete from private.message_request_log where sent_at < now() - interval '1 day';
  delete from public.friendships
    where status = 'rejected' and responded_at < now() - interval '7 days';
  delete from public.circle_requests where created_at < now() - interval '30 days';
$$;
revoke all on function private.purge_old_data() from public, authenticated;
