-- Hide my location from one person, even a friend who shares one or more circles with me (D34).
-- The person sees me "En pausa" (as with a pause) and is not told anything else. Chats, friendship
-- and circles do not change: that is the difference with a block.

create table public.location_hides (
  owner_id uuid not null references public.profiles on delete cascade,
  viewer_id uuid not null references public.profiles on delete cascade,
  -- 'infinity' = until I show myself again.
  until timestamptz not null,
  created_at timestamptz not null default now(),
  primary key (owner_id, viewer_id),
  check (owner_id <> viewer_id)
);
create index location_hides_viewer_id_idx on public.location_hides (viewer_id);

-- Only the owner reads their list. Writes go through set_location_hide (no write policies).
alter table public.location_hides enable row level security;
create policy location_hides_select on public.location_hides for select to authenticated
  using (owner_id = (select auth.uid()));

-- People hiding from me right now.
create function private.hidden_from_me() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select owner_id from public.location_hides
  where viewer_id = auth.uid() and until > now();
$$;

revoke all on function private.hidden_from_me() from public;
grant execute on function private.hidden_from_me() to authenticated;

drop policy live_locations_select on public.live_locations;
create policy live_locations_select on public.live_locations for select to authenticated
  using (
    user_id = (select auth.uid())
    or (
      user_id in (select private.my_live_circle_mates())
      and private.is_sharing(user_id)
      and user_id not in (select private.my_block_set())
      and user_id not in (select private.hidden_from_me())
    )
  );

-- Hide from someone until an end in the future ('infinity' for no limit); null shows me again.
create function public.set_location_hide(viewer uuid, until timestamptz)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_uid();
begin
  if viewer is null or viewer = uid then
    raise exception 'invalid_viewer' using errcode = '22023';
  end if;
  if until is null then
    delete from public.location_hides where owner_id = uid and viewer_id = viewer;
  else
    if until <= now() then
      raise exception 'hide_in_past' using errcode = '22023';
    end if;
    insert into public.location_hides (owner_id, viewer_id, until)
    values (uid, viewer, until)
    on conflict (owner_id, viewer_id) do update set until = excluded.until;
  end if;
  -- Touch the profile so open maps refresh (they listen to profile UPDATE events).
  update public.profiles set id = id where id = uid;
end;
$$;

revoke execute on function public.set_location_hide(uuid, timestamptz) from public, anon;
grant execute on function public.set_location_hide(uuid, timestamptz) to authenticated;

-- For the viewer's map: who hides from me and until when, shown as "En pausa".
create function public.hidden_from_me()
returns table (user_id uuid, until timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select owner_id, until from public.location_hides
  where viewer_id = auth.uid() and until > now();
$$;

revoke execute on function public.hidden_from_me() from public, anon;
grant execute on function public.hidden_from_me() to authenticated;
