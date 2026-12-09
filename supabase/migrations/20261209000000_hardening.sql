-- Post-redesign audit: speed and hardening. No behavior change for people; the RLS tests in
-- supabase/tests cover every policy rewritten here.

-- ---------------------------------------------------------------------------
-- 1. Indexes on foreign keys that had none. Without them, deleting an account or a message
--    (ON DELETE SET NULL / CASCADE) scans the whole referencing table.
-- ---------------------------------------------------------------------------
create index if not exists circles_created_by_idx on public.circles (created_by);
create index if not exists circle_invites_created_by_idx on public.circle_invites (created_by);
create index if not exists circle_invites_used_by_idx on public.circle_invites (used_by)
  where used_by is not null;
create index if not exists conversations_created_by_idx on public.conversations (created_by);
create index if not exists messages_reply_to_idx on public.messages (reply_to)
  where reply_to is not null;
-- The daily purge deletes by age across every person.
create index if not exists location_history_recorded_at_idx
  on public.location_history (recorded_at);

-- ---------------------------------------------------------------------------
-- 2. Membership sets, computed once per query. A policy that calls a per-row function
--    (is_conversation_member(conversation_id)) runs one lookup for every row it reads; a
--    policy written as `col in (select private.my_...())` runs the lookup once and then
--    checks each row against the set (Supabase RLS performance guide).
-- ---------------------------------------------------------------------------
create function private.my_circles() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select circle_id from public.circle_members where user_id = auth.uid();
$$;

create function private.my_conversations() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select conversation_id from public.conversation_members where user_id = auth.uid();
$$;

-- People who share at least one circle with the caller (the caller included).
create function private.my_circle_mates() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select distinct b.user_id
  from public.circle_members a
  join public.circle_members b using (circle_id)
  where a.user_id = auth.uid();
$$;

revoke all on function private.my_circles() from public;
revoke all on function private.my_conversations() from public;
revoke all on function private.my_circle_mates() from public;
grant execute on function private.my_circles() to authenticated;
grant execute on function private.my_conversations() to authenticated;
grant execute on function private.my_circle_mates() to authenticated;

-- profiles
drop policy profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or id in (select private.my_circle_mates()));

-- circles and their members
drop policy circles_select on public.circles;
create policy circles_select on public.circles for select to authenticated
  using (id in (select private.my_circles()));

drop policy circle_members_select on public.circle_members;
create policy circle_members_select on public.circle_members for select to authenticated
  using (circle_id in (select private.my_circles()));

-- live locations: circle-mates only, and only while the owner is sharing
drop policy live_locations_select on public.live_locations;
create policy live_locations_select on public.live_locations for select to authenticated
  using (
    user_id = (select auth.uid())
    or (user_id in (select private.my_circle_mates()) and private.is_sharing(user_id))
  );

-- conversations, their members and messages
drop policy conversations_select on public.conversations;
create policy conversations_select on public.conversations for select to authenticated
  using (id in (select private.my_conversations()));

drop policy conversation_members_select on public.conversation_members;
create policy conversation_members_select on public.conversation_members for select
  to authenticated using (conversation_id in (select private.my_conversations()));

drop policy messages_select on public.messages;
create policy messages_select on public.messages for select to authenticated
  using (conversation_id in (select private.my_conversations()));

drop policy messages_insert on public.messages;
create policy messages_insert on public.messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and conversation_id in (select private.my_conversations())
  );

-- reactions: visible to whoever can see the message
create or replace function private.can_see_message(m uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.messages msg
    join public.conversation_members cm
      on cm.conversation_id = msg.conversation_id and cm.user_id = auth.uid()
    where msg.id = m
  );
$$;

-- ---------------------------------------------------------------------------
-- 3. Hardening
-- ---------------------------------------------------------------------------

-- A group chat has at most 50 people (the picker never offers more): an unbounded array
-- would let one call insert thousands of rows.
create or replace function public.create_group(title text, members uuid[]) returns uuid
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
  if array_length(members, 1) > 50 then
    raise exception 'too_many_members' using errcode = '22023';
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

-- A shared location must carry numeric coordinates in range (the map reads them as numbers).
create function private.check_location_payload() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.kind = 'location' and (
    jsonb_typeof(new.payload -> 'lat') <> 'number'
    or jsonb_typeof(new.payload -> 'lng') <> 'number'
    or (new.payload ->> 'lat')::double precision not between -90 and 90
    or (new.payload ->> 'lng')::double precision not between -180 and 180
  ) then
    raise exception 'invalid_location' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger messages_check_location
  before insert or update of payload on public.messages
  for each row execute function private.check_location_payload();

-- Trigger functions are never called directly: nobody needs execute on them.
revoke all on function private.keep_newest_live_location() from public;
revoke all on function private.handle_new_user() from public;
revoke all on function private.after_circle_member_deleted() from public;
revoke all on function private.stamp_message() from public;
revoke all on function private.after_message_inserted() from public;
revoke all on function private.after_circle_member_deleted_directs() from public;
revoke all on function private.check_location_payload() from public;
