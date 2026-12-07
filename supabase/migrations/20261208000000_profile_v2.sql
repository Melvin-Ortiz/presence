-- v2, bloque 6: emoji avatar (alternative to a photo) and a short status line.
-- Same table, so the existing profiles RLS policies apply: everyone edits only their own row,
-- and only circle-mates can read it (docs/04, "Políticas").
alter table public.profiles
  add column avatar_emoji text
    check (avatar_emoji is null or char_length(avatar_emoji) between 1 and 16),
  add column status_text text
    check (status_text is null or char_length(btrim(status_text)) between 1 and 60);

comment on column public.profiles.avatar_emoji is
  'Emoji shown instead of initials when there is no photo (v2).';
comment on column public.profiles.status_text is
  'Short status shown to circle-mates, e.g. "En el trabajo" (v2).';
