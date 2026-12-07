-- Presence: phase 4 (chats and ntfy notifications).

-- ---------------------------------------------------------------------------
-- One direct conversation per pair of people
-- ---------------------------------------------------------------------------
alter table public.conversations add column direct_key text unique;
alter table public.conversations
  add constraint conversations_direct_key_check check ((kind = 'direct') = (direct_key is not null));

-- Set by the notify-message Edge Function so a message is notified at most once.
-- Clients cannot write it (messages only grants update on body/payload/edited_at/deleted_at).
alter table public.messages add column notified_at timestamptz;

-- A location message carries {lat, lng, accuracy_m}; a text message carries a body.
alter table public.messages add constraint messages_content_check check (
  (kind = 'text' and body is not null and char_length(trim(body)) > 0)
  or (kind = 'location' and payload ? 'lat' and payload ? 'lng')
  or kind = 'image'
);

-- ---------------------------------------------------------------------------
-- The server stamps created_at: clients cannot backdate messages, and messages sent in
-- the same transaction still get a stable order (clock_timestamp, not now()).
-- ---------------------------------------------------------------------------
create function private.stamp_message() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.created_at := clock_timestamp();
  new.notified_at := null;
  return new;
end;
$$;

create trigger messages_before_insert
  before insert on public.messages
  for each row execute function private.stamp_message();

-- ---------------------------------------------------------------------------
-- Keep conversations.last_message_at current (clients cannot update conversations)
-- ---------------------------------------------------------------------------
create function private.after_message_inserted() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.conversations set last_message_at = new.created_at
  where id = new.conversation_id
    and (last_message_at is null or last_message_at < new.created_at);
  -- Sending a message means the sender has read the conversation up to it.
  update public.conversation_members set last_read_at = new.created_at
  where conversation_id = new.conversation_id and user_id = new.sender_id
    and (last_read_at is null or last_read_at < new.created_at);
  return new;
end;
$$;

create trigger messages_after_insert
  after insert on public.messages
  for each row execute function private.after_message_inserted();

-- ---------------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------------

-- Opens (or creates) the 1:1 chat with someone who shares a circle with the caller.
create function public.get_or_create_direct(other uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  key text;
  conv uuid;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if other = uid or not private.shares_circle_with(other) then
    raise exception 'not_circle_mate' using errcode = '42501';
  end if;

  key := least(uid::text, other::text) || ':' || greatest(uid::text, other::text);
  select id into conv from public.conversations where direct_key = key;
  if conv is null then
    insert into public.conversations (kind, direct_key, created_by)
      values ('direct', key, uid)
      on conflict (direct_key) do nothing
      returning id into conv;
    if conv is null then -- created concurrently by the other person
      select id into conv from public.conversations where direct_key = key;
    end if;
  end if;
  -- Re-add both people (e.g. after leaving and rejoining a circle).
  insert into public.conversation_members (conversation_id, user_id)
    values (conv, uid), (conv, other)
    on conflict do nothing;
  return conv;
end;
$$;

-- Creates a group chat with circle-mates of the caller.
create function public.create_group(title text, members uuid[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  conv uuid;
  m uuid;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if char_length(trim(coalesce(title, ''))) not between 1 and 60 then
    raise exception 'invalid_title' using errcode = '22023';
  end if;
  if coalesce(array_length(members, 1), 0) = 0 then
    raise exception 'no_members' using errcode = '22023';
  end if;
  foreach m in array members loop
    if m <> uid and not private.shares_circle_with(m) then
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

-- Leaves a manual group chat (circle chats are left by leaving the circle).
create function public.leave_group(conversation uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.conversations where id = conversation and kind = 'group') then
    raise exception 'not_a_group' using errcode = '22023';
  end if;
  delete from public.conversation_members
  where conversation_id = conversation and user_id = auth.uid();
end;
$$;

-- New secret ntfy topic (if the old one leaked). Returns the new topic.
create function public.rotate_ntfy_topic() returns text
language sql security definer set search_path = '' as $$
  update public.notification_settings
  set ntfy_topic = 'presence-' || gen_random_uuid()::text, updated_at = now()
  where user_id = auth.uid()
  returning ntfy_topic;
$$;

-- Conversation list with last message and unread count. Security invoker: RLS applies.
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
  member_names text[]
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
      where cm.conversation_id = c.id and cm.user_id <> (select auth.uid()))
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

revoke execute on function public.get_or_create_direct(uuid) from public, anon;
revoke execute on function public.create_group(text, uuid[]) from public, anon;
revoke execute on function public.leave_group(uuid) from public, anon;
revoke execute on function public.rotate_ntfy_topic() from public, anon;
revoke execute on function public.list_conversations() from public, anon;
grant execute on function public.get_or_create_direct(uuid) to authenticated;
grant execute on function public.create_group(text, uuid[]) to authenticated;
grant execute on function public.leave_group(uuid) to authenticated;
grant execute on function public.rotate_ntfy_topic() to authenticated;
grant execute on function public.list_conversations() to authenticated;

-- ---------------------------------------------------------------------------
-- 1:1 chats exist only between people who share a circle. When someone leaves (or is
-- expelled from) their last shared circle, both lose access to their direct chat.
-- Rejoining a circle and tapping "Escribir" adds them back with the history intact.
-- ---------------------------------------------------------------------------
create function private.after_circle_member_deleted_directs() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.conversation_members cm
  using public.conversations c, public.conversation_members other
  where c.id = cm.conversation_id
    and c.kind = 'direct'
    and other.conversation_id = c.id
    and other.user_id <> cm.user_id
    and (cm.user_id = old.user_id or other.user_id = old.user_id)
    and not exists (
      select 1 from public.circle_members a
      join public.circle_members b using (circle_id)
      where a.user_id = cm.user_id and b.user_id = other.user_id
    );
  return old;
end;
$$;

create trigger circle_members_after_delete_directs
  after delete on public.circle_members
  for each row execute function private.after_circle_member_deleted_directs();
