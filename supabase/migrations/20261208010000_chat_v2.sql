-- v2, bloque 7: reactions, replies and photos in chats (docs/10-plan-v2.md).

-- ---------------------------------------------------------------------------
-- Replies: a message may quote an earlier message of the same conversation.
-- ---------------------------------------------------------------------------
alter table public.messages
  add column reply_to uuid references public.messages on delete set null;

create function private.check_reply() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.reply_to is not null and not exists (
    select 1 from public.messages m
    where m.id = new.reply_to and m.conversation_id = new.conversation_id
  ) then
    raise exception 'reply_to must be a message of the same conversation'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger messages_check_reply
  before insert on public.messages
  for each row execute function private.check_reply();

-- ---------------------------------------------------------------------------
-- Photos: kind 'image' carries {path, width, height}; files live in the private
-- chat-media bucket under <conversation_id>/<file>, readable only by its members.
-- ---------------------------------------------------------------------------
alter table public.messages drop constraint messages_content_check;
alter table public.messages add constraint messages_content_check check (
  (kind = 'text' and body is not null and char_length(trim(body)) > 0)
  or (kind = 'location' and payload ? 'lat' and payload ? 'lng')
  or (kind = 'image' and payload ? 'path')
);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat-media', 'chat-media', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Conversation id from a storage path, or null if the folder is not a uuid.
create function private.media_conversation(object_name text) returns uuid
language sql immutable set search_path = '' as $$
  select case
    when split_part(object_name, '/', 1)
      ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then split_part(object_name, '/', 1)::uuid
  end;
$$;

create policy chat_media_select on storage.objects for select to authenticated
  using (
    bucket_id = 'chat-media'
    and private.is_conversation_member(private.media_conversation(name))
  );
-- File names start with the uploader's id (<conversation>/<user>-<time>.<ext>), so only
-- the sender can remove a photo (when they delete the message).
create policy chat_media_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'chat-media'
    and private.is_conversation_member(private.media_conversation(name))
    and split_part(name, '/', 2) like (select auth.uid())::text || '-%'
  );
create policy chat_media_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'chat-media'
    and split_part(name, '/', 2) like (select auth.uid())::text || '-%'
  );

-- ---------------------------------------------------------------------------
-- Reactions: one row per (message, person, emoji). Visible to the conversation.
-- ---------------------------------------------------------------------------
create table public.message_reactions (
  message_id uuid not null references public.messages on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  emoji text not null check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (message_id, user_id, emoji)
);
create index message_reactions_user_id_idx on public.message_reactions (user_id);

create function private.can_see_message(m uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.messages msg
    where msg.id = m and private.is_conversation_member(msg.conversation_id)
  );
$$;

alter table public.message_reactions enable row level security;

create policy message_reactions_select on public.message_reactions for select
  to authenticated using (private.can_see_message(message_id));
create policy message_reactions_insert on public.message_reactions for insert
  to authenticated
  with check (user_id = (select auth.uid()) and private.can_see_message(message_id));
create policy message_reactions_delete on public.message_reactions for delete
  to authenticated using (user_id = (select auth.uid()));

revoke all on public.message_reactions from anon;
revoke update on public.message_reactions from authenticated;

alter publication supabase_realtime add table public.message_reactions;

-- Same rule as the other private helpers: only signed-in clients may call them.
revoke all on function private.check_reply() from public;
revoke all on function private.media_conversation(text) from public;
revoke all on function private.can_see_message(uuid) from public;
grant execute on function private.media_conversation(text) to authenticated;
grant execute on function private.can_see_message(uuid) to authenticated;
