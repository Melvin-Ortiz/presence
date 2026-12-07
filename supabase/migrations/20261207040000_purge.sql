-- Presence: phase 5. Daily purge: location history older than 7 days (docs/01, privacy)
-- and invites that expired more than a day ago.

create function private.purge_old_data() returns void
language sql security definer set search_path = '' as $$
  delete from public.location_history where recorded_at < now() - interval '7 days';
  delete from public.circle_invites where expires_at < now() - interval '1 day';
$$;
revoke all on function private.purge_old_data() from public, authenticated;

-- Supabase Cron (pg_cron) is available on the Free plan. The local test database has no
-- pg_cron, so the schedule is created only where the extension exists.
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('presence-purge', '17 4 * * *', 'select private.purge_old_data()');
  else
    raise notice 'pg_cron not available: schedule private.purge_old_data() another way (docs/04)';
  end if;
end;
$$;
