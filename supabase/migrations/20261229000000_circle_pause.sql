-- Pause sharing in one circle and keep it live in another (D33).
-- The pause in profiles.sharing_paused_until still hides the location from everyone. This adds
-- a pause per membership: circle_members.sharing_paused_until (null = sharing in that circle,
-- 'infinity' = until resumed). A circle-mate sees the location only through a shared circle
-- where the owner is not paused; someone who shares two circles with the owner still sees it
-- through the one that is live.

alter table public.circle_members add column sharing_paused_until timestamptz;

-- People whose location reaches me through at least one live shared circle.
create function private.my_live_circle_mates() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select distinct b.user_id
  from public.circle_members a
  join public.circle_members b using (circle_id)
  where a.user_id = auth.uid()
    and (b.sharing_paused_until is null or b.sharing_paused_until <= now());
$$;

revoke all on function private.my_live_circle_mates() from public;
grant execute on function private.my_live_circle_mates() to authenticated;

drop policy live_locations_select on public.live_locations;
create policy live_locations_select on public.live_locations for select to authenticated
  using (
    user_id = (select auth.uid())
    or (
      user_id in (select private.my_live_circle_mates())
      and private.is_sharing(user_id)
      and user_id not in (select private.my_block_set())
    )
  );

-- circle_members has no update policy (roles change through RPCs): the pause does too.
-- Only your own membership, and only an end in the future (null resumes).
create function public.set_circle_pause(circle uuid, until timestamptz)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_uid();
begin
  if until is not null and until <= now() then
    raise exception 'pause_in_past' using errcode = '22023';
  end if;
  update public.circle_members
  set sharing_paused_until = until
  where circle_id = circle and user_id = uid;
  if not found then
    raise exception 'not_a_member' using errcode = '42501';
  end if;
  -- Touch the profile so open maps refresh (they listen to profile UPDATE events). Adding
  -- circle_members to Realtime instead would also publish its DELETE events, which are not
  -- filtered by RLS and would reveal who is in which circle.
  update public.profiles set id = id where id = uid;
end;
$$;

revoke execute on function public.set_circle_pause(uuid, timestamptz) from public, anon;
grant execute on function public.set_circle_pause(uuid, timestamptz) to authenticated;
