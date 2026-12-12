-- "Permitir que me sigan": on by default. When off, circle-mates still see you on the map but
-- the app does not offer to follow you (live route and camera tracking).
alter table public.privacy_settings
  add column allow_follow boolean not null default true;

grant select (allow_follow), update (allow_follow) on public.privacy_settings to authenticated;

-- privacy_settings stays owner-only; circle-mates learn only who opted out, per circle.
create function public.unfollowable_members(circle uuid)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select ps.user_id
  from public.circle_members cm
  join public.privacy_settings ps on ps.user_id = cm.user_id
  where cm.circle_id = circle
    and not ps.allow_follow
    and private.is_circle_member(circle);
$$;

revoke execute on function public.unfollowable_members(uuid) from public, anon;
grant execute on function public.unfollowable_members(uuid) to authenticated;
