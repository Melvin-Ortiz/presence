-- Presence: second hardening pass after the security and performance advisors.
--
-- 1. A deleted message keeps no content. Soft delete keeps the row (replies keep pointing at
--    it) but the text, coordinates and media path were still stored; now they are wiped when
--    the message is deleted, the deletion time comes from the server, and a deleted message
--    can no longer be edited or restored.
-- 2. private.join_attempts gets a primary key (advisor: table without primary key).
-- 3. public.rls_auto_enable(), the event-trigger function Supabase adds to turn RLS on for new
--    tables, is security definer and was executable by anon and authenticated. It only runs as
--    an event trigger, so nobody needs execute on it. It does not exist in the test database.

-- 1. Deleted messages --------------------------------------------------------------------------

alter table public.messages drop constraint messages_content_check;
alter table public.messages add constraint messages_content_check check (
  (deleted_at is not null and body is null and payload is null)
  or (kind = 'text' and body is not null and char_length(trim(body)) > 0)
  or (kind = 'location' and payload ? 'lat' and payload ? 'lng')
  or (kind = 'image' and payload ? 'path')
  or (kind = 'audio' and payload ? 'path' and payload ? 'duration_ms')
);

-- Wipe what earlier deletions left behind.
update public.messages set body = null, payload = null
  where deleted_at is not null and (body is not null or payload is not null);

create function private.guard_message_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.deleted_at is not null then
    raise exception 'message_deleted' using errcode = '42501';
  end if;
  if new.deleted_at is not null then
    new.deleted_at := now();
    new.body := null;
    new.payload := null;
    new.edited_at := old.edited_at;
  end if;
  return new;
end;
$$;
revoke all on function private.guard_message_update() from public;

-- Named to sort before messages_check_location and messages_check_media, which then see the
-- wiped payload and skip it.
create trigger messages_a_guard_update
  before update on public.messages
  for each row execute function private.guard_message_update();

-- 2. join_attempts primary key ------------------------------------------------------------------

alter table private.join_attempts add column id bigint generated always as identity;
alter table private.join_attempts add primary key (id);

-- 3. rls_auto_enable ----------------------------------------------------------------------------

do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end;
$$;
