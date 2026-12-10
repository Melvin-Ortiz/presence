-- Presence: voice notes in chats. A voice note is a message of kind 'audio' whose payload
-- points at an m4a/AAC file in the private chat-media bucket, with its length and a small
-- waveform (0-100 bars) drawn by the player. Photos and voice notes must point inside their
-- own chat folder and be named after their sender, as the storage policies already require.

alter table public.messages drop constraint messages_kind_check;
alter table public.messages add constraint messages_kind_check
  check (kind in ('text', 'location', 'image', 'audio'));

alter table public.messages drop constraint messages_content_check;
alter table public.messages add constraint messages_content_check check (
  (kind = 'text' and body is not null and char_length(trim(body)) > 0)
  or (kind = 'location' and payload ? 'lat' and payload ? 'lng')
  or (kind = 'image' and payload ? 'path')
  or (kind = 'audio' and payload ? 'path' and payload ? 'duration_ms')
);

-- Media payloads: path in this chat's folder and named after the sender; a voice note lasts
-- between 0.5 s and 10 min and carries at most 100 waveform bars from 0 to 100.
create function private.check_media_payload() returns trigger
language plpgsql set search_path = '' as $$
declare
  p text := new.payload ->> 'path';
begin
  if new.kind not in ('image', 'audio') then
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
  return new;
end;
$$;
revoke all on function private.check_media_payload() from public;

create trigger messages_check_media
  before insert or update of payload on public.messages
  for each row execute function private.check_media_payload();

-- The bucket accepts voice notes too: AAC in an MPEG-4 container from the phones (m4a).
update storage.buckets
  set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'audio/mp4', 'audio/aac']
  where id = 'chat-media';
