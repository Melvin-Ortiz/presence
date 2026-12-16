-- "Voy en camino" and meeting points (D36).
-- A trip: I am on my way to a destination; my circle sees where to and the estimated arrival.
-- A meeting point: one per circle, set by anyone in it; everybody sees it on the map.

-- ---------------------------------------------------------------------------
-- Trips: one at a time per person, shown to one circle.
-- ---------------------------------------------------------------------------
create table public.trips (
  user_id uuid primary key references public.profiles on delete cascade,
  circle_id uuid not null,
  dest_name text not null check (char_length(btrim(dest_name)) between 1 and 40),
  dest_lat double precision not null check (dest_lat between -90 and 90),
  dest_lng double precision not null check (dest_lng between -180 and 180),
  eta timestamptz,
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Leaving the circle ends the trip shown there.
  foreign key (circle_id, user_id) references public.circle_members (circle_id, user_id)
    on delete cascade
);
create index trips_circle_id_idx on public.trips (circle_id);
alter table public.trips enable row level security;

-- Circle mates see it while I share my location (a paused person shows no trip).
create policy trips_select on public.trips for select to authenticated
  using (
    user_id = (select auth.uid())
    or (circle_id in (select private.my_circles()) and private.is_sharing(user_id))
  );
create policy trips_insert on public.trips for insert to authenticated
  with check (user_id = (select auth.uid()) and private.is_circle_member(circle_id));
create policy trips_update on public.trips for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and private.is_circle_member(circle_id));
create policy trips_delete on public.trips for delete to authenticated
  using (user_id = (select auth.uid()));
grant select, insert, update, delete on public.trips to authenticated;

-- ---------------------------------------------------------------------------
-- Meeting points: one per circle, anyone in the circle sets or clears it.
-- ---------------------------------------------------------------------------
create table public.meeting_points (
  circle_id uuid primary key references public.circles on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  set_by uuid not null references public.profiles on delete cascade,
  expires_at timestamptz not null check (expires_at <= now() + interval '25 hours'),
  created_at timestamptz not null default now()
);
alter table public.meeting_points enable row level security;

create policy meeting_points_select on public.meeting_points for select to authenticated
  using (circle_id in (select private.my_circles()) and expires_at > now());
create policy meeting_points_insert on public.meeting_points for insert to authenticated
  with check (set_by = (select auth.uid()) and private.is_circle_member(circle_id));
create policy meeting_points_update on public.meeting_points for update to authenticated
  using (private.is_circle_member(circle_id))
  with check (set_by = (select auth.uid()) and private.is_circle_member(circle_id));
create policy meeting_points_delete on public.meeting_points for delete to authenticated
  using (private.is_circle_member(circle_id));
grant select, insert, update, delete on public.meeting_points to authenticated;

-- Old trips and meeting points go away by themselves.
create or replace function private.purge_trips() returns void
language sql security definer set search_path = '' as $$
  delete from public.trips where updated_at < now() - interval '6 hours';
  delete from public.meeting_points where expires_at < now();
$$;
revoke all on function private.purge_trips() from public;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('presence-trips', '*/30 * * * *', 'select private.purge_trips()');
  end if;
end;
$$;

-- Open maps learn about changes through the profile row (UPDATE events pass RLS), like the
-- pauses (D33). These tables stay out of Realtime: DELETE events skip RLS and would reveal ids.
create function private.touch_profile_for_trip() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set id = id where id = coalesce(new.user_id, old.user_id);
  return null;
end;
$$;
create trigger trips_touch_profile
  after insert or update or delete on public.trips
  for each row execute function private.touch_profile_for_trip();

create function private.touch_profile_for_meeting_point() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set id = id where id = coalesce(auth.uid(), new.set_by, old.set_by);
  return null;
end;
$$;
create trigger meeting_points_touch_profile
  after insert or update or delete on public.meeting_points
  for each row execute function private.touch_profile_for_meeting_point();
revoke all on function private.touch_profile_for_trip() from public;
revoke all on function private.touch_profile_for_meeting_point() from public;
