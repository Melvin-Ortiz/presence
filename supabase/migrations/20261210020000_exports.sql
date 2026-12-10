-- Copyright © 2026 Quisoft One. Todos los derechos reservados.
-- Presence: private bucket for "Descargar mis datos" (Edge Function export-data).
-- Files live under exports/<user id>/, one copy per person, written and signed only by the
-- function with the service role: no storage policy grants clients any access. The app opens
-- the 1-hour signed URL the function returns. delete-account removes the folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('exports', 'exports', false, 52428800, array['application/json'])
on conflict (id) do nothing;
