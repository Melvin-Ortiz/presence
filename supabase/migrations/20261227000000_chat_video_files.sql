-- Presence: videos and documents in chats (app 2.6.0, which adds expo-video and
-- expo-document-picker). Both live in the private chat-media bucket like photos and voice
-- notes, in their chat's folder and named after their sender.
--   video: { path, duration_ms (0.5 s – 5 min), width?, height? }
--   file:  { path, name (1–200 chars), size (bytes, ≤ 25 MB), mime? }

alter table public.messages drop constraint messages_kind_check;
alter table public.messages add constraint messages_kind_check
  check (kind in ('text', 'location', 'image', 'audio', 'video', 'file'));

alter table public.messages drop constraint messages_content_check;
alter table public.messages add constraint messages_content_check check (
  (deleted_at is not null and body is null and payload is null)
  or (kind = 'text' and body is not null and char_length(trim(body)) > 0)
  or (kind = 'location' and payload ? 'lat' and payload ? 'lng')
  or (kind = 'image' and payload ? 'path')
  or (kind = 'audio' and payload ? 'path' and payload ? 'duration_ms')
  or (kind = 'video' and payload ? 'path' and payload ? 'duration_ms')
  or (kind = 'file' and payload ? 'path' and payload ? 'name' and payload ? 'size')
);

create or replace function private.check_media_payload() returns trigger
language plpgsql set search_path = '' as $$
declare
  p text := new.payload ->> 'path';
begin
  if new.kind not in ('image', 'audio', 'video', 'file') or new.payload is null then
    return new;
  end if;
  if jsonb_typeof(new.payload -> 'path') <> 'string'
    or split_part(p, '/', 1) <> new.conversation_id::text
    or split_part(p, '/', 2) not like new.sender_id::text || '-%'
    or split_part(p, '/', 3) <> ''
  then
    raise exception 'invalid_media_path' using errcode = '23514';
  end if;
  if new.kind = 'audio' and (
    jsonb_typeof(new.payload -> 'duration_ms') <> 'number'
    or (new.payload ->> 'duration_ms')::numeric not between 500 and 600000
    or (new.payload ? 'waveform' and (
      jsonb_typeof(new.payload -> 'waveform') <> 'array'
      or jsonb_array_length(new.payload -> 'waveform') > 100
      or exists (
        select 1 from jsonb_array_elements(new.payload -> 'waveform') w
        where jsonb_typeof(w) <> 'number' or w::text::numeric not between 0 and 100
      )
    ))
  ) then
    raise exception 'invalid_voice_note' using errcode = '23514';
  end if;
  if new.kind = 'video' and (
    jsonb_typeof(new.payload -> 'duration_ms') <> 'number'
    or (new.payload ->> 'duration_ms')::numeric not between 0 and 300000
  ) then
    raise exception 'invalid_video' using errcode = '23514';
  end if;
  if new.kind = 'file' and (
    jsonb_typeof(new.payload -> 'name') <> 'string'
    or char_length(new.payload ->> 'name') not between 1 and 200
    or jsonb_typeof(new.payload -> 'size') <> 'number'
    or (new.payload ->> 'size')::numeric not between 1 and 26214400
  ) then
    raise exception 'invalid_file' using errcode = '23514';
  end if;
  return new;
end;
$$;

-- 25 MB per file (the Free plan allows up to 50 MB per upload). Photos stay at 5 MB and voice
-- notes at their own cap, checked by the app before uploading.
update storage.buckets
  set file_size_limit = 26214400,
      allowed_mime_types = array[
        'image/jpeg', 'image/png', 'image/webp',
        'audio/mp4', 'audio/aac',
        'video/mp4', 'video/quicktime',
        'application/pdf', 'text/plain', 'text/csv',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-powerpoint',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
        'application/zip'
      ]
  where id = 'chat-media';
