-- Health check for the external monitor and the app (docs/INCIDENTES.md).
-- Answers only "the database is up": no data, nothing about the caller.
create function public.status_ping() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('ok', true, 'at', now());
$$;
revoke all on function public.status_ping() from public;
grant execute on function public.status_ping() to anon, authenticated;
