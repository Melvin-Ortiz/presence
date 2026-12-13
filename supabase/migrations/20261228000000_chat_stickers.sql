-- Presence: stickers in chats. A sticker is one of the app's bundled images, so the message
-- stores only its id: { sticker: 'hola' }. No file, no storage. Message requests stay text-only
-- (their policy already allows only kind = 'text').

alter table public.messages drop constraint messages_kind_check;
alter table public.messages add constraint messages_kind_check
  check (kind in ('text', 'location', 'image', 'audio', 'video', 'file', 'sticker'));

alter table public.messages drop constraint messages_content_check;
alter table public.messages add constraint messages_content_check check (
  (deleted_at is not null and body is null and payload is null)
  or (kind = 'text' and body is not null and char_length(trim(body)) > 0)
  or (kind = 'location' and payload ? 'lat' and payload ? 'lng')
  or (kind = 'image' and payload ? 'path')
  or (kind = 'audio' and payload ? 'path' and payload ? 'duration_ms')
  or (kind = 'video' and payload ? 'path' and payload ? 'duration_ms')
  or (kind = 'file' and payload ? 'path' and payload ? 'name' and payload ? 'size')
  or (kind = 'sticker' and coalesce(
        jsonb_typeof(payload -> 'sticker') = 'string'
        and payload ->> 'sticker' ~ '^[a-z0-9-]{1,32}$', false))
);
