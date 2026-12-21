-- Realtime that scales (docs/CAPACIDAD-Y-COSTOS.md). Until now each map subscribed to every
-- change of live_locations through Postgres Changes, and Realtime checked each change against each
-- connected person: the work grew with the square of the people online and broke at a few
-- hundred. Now the database works out once who may see a new location and sends it on a private
-- Broadcast topic per viewer ('loc:<viewer id>'), which only that person can join.
--
-- It also tells the phone when somebody is looking, so it uploads every second only then
-- (public.push_location, src/location/motion.ts).

-- ---------------------------------------------------------------------------------------------
-- 1. Who may see someone's live location: the same rule as the live_locations_select policy,
--    seen from the owner. A SQL test compares both for every pair of the fixtures.
-- ---------------------------------------------------------------------------------------------
create function private.location_viewers(owner uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select distinct a.user_id
  from public.circle_members b
  join public.circle_members a on a.circle_id = b.circle_id and a.user_id <> owner
  where b.user_id = owner
    and (b.sharing_paused_until is null or b.sharing_paused_until <= now())
    and private.is_sharing(owner)
    and not exists (
      select 1 from public.blocks k
      where (k.blocker_id = owner and k.blocked_id = a.user_id)
         or (k.blocker_id = a.user_id and k.blocked_id = owner))
    and not exists (
      select 1 from public.location_hides h
      where h.owner_id = owner and h.viewer_id = a.user_id and h.until > now()
        -- A minor cannot hide from their guardian (private.hidden_from_me).
        and not (
          private.is_family_child(owner)
          and exists (
            select 1 from public.circle_members g
            join public.circle_members c
              on c.circle_id = g.circle_id and c.family_role = 'child' and c.user_id = owner
            where g.user_id = a.user_id and g.family_role = 'guardian')));
$$;
revoke all on function private.location_viewers(uuid) from public;

-- ---------------------------------------------------------------------------------------------
-- 2. Each new position goes to each viewer's private topic. Only when the position changes:
--    an upsert that the keep-newest guard turned down rewrites the same row and sends nothing.
-- ---------------------------------------------------------------------------------------------
create function private.broadcast_live_location() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v uuid;
  payload jsonb := jsonb_build_object(
    'user_id', new.user_id, 'lat', new.lat, 'lng', new.lng, 'accuracy_m', new.accuracy_m,
    'speed_mps', new.speed_mps, 'battery_level', new.battery_level,
    'is_charging', new.is_charging, 'recorded_at', new.recorded_at);
begin
  -- A Realtime problem must never lose the upload itself: the map still refetches.
  begin
    for v in select private.location_viewers(new.user_id) loop
      perform realtime.send(payload, 'location', 'loc:' || v::text, true);
    end loop;
  exception when others then
    raise warning 'broadcast_live_location: %', sqlerrm;
  end;
  return null;
end;
$$;
revoke all on function private.broadcast_live_location() from public;

create trigger live_locations_broadcast_insert
  after insert on public.live_locations
  for each row execute function private.broadcast_live_location();
create trigger live_locations_broadcast_update
  after update on public.live_locations
  for each row when (new.recorded_at is distinct from old.recorded_at)
  execute function private.broadcast_live_location();

-- Changes that alter who appears on a map (pause, name, photo) send a short "refresh" to the
-- circle mates, who refetch through RLS. The event names nobody's location.
create function private.broadcast_map_refresh() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v uuid;
  who uuid := (to_jsonb(new) ->> case tg_table_name when 'profiles' then 'id' else 'user_id' end)::uuid;
begin
  for v in
    select distinct a.user_id from public.circle_members b
    join public.circle_members a on a.circle_id = b.circle_id and a.user_id <> who
    where b.user_id = who
  loop
    begin
      perform realtime.send(jsonb_build_object('user_id', who), 'refresh', 'loc:' || v::text, true);
    exception when others then
      raise warning 'broadcast_map_refresh: %', sqlerrm;
    end;
  end loop;
  return null;
end;
$$;
revoke all on function private.broadcast_map_refresh() from public;

create trigger profiles_broadcast_refresh
  after update of sharing_paused_until, display_name, avatar_emoji, avatar_url, color
  on public.profiles
  for each row execute function private.broadcast_map_refresh();
create trigger circle_members_broadcast_refresh
  after update of sharing_paused_until on public.circle_members
  for each row execute function private.broadcast_map_refresh();

-- Only the owner of a topic can join it. Nobody can send on it from the app (no insert policy):
-- every message comes from the triggers above.
create policy presence_own_location_topic on realtime.messages for select to authenticated
  using (realtime.topic() = 'loc:' || (select auth.uid())::text);

-- ---------------------------------------------------------------------------------------------
-- 3. Somebody is looking: a map open on a circle marks its other members as watched for two
--    minutes (the app renews it every minute while the map is on screen). An active live link
--    counts too. The phone of a watched person on the move uploads every second; otherwise every
--    15 seconds on the move and every minute standing still.
-- ---------------------------------------------------------------------------------------------
create table public.location_watch (
  user_id uuid primary key references public.profiles on delete cascade,
  until timestamptz not null
);
alter table public.location_watch enable row level security;
create policy location_watch_select on public.location_watch for select to authenticated
  using (user_id = (select auth.uid()));
revoke insert, update, delete on public.location_watch from anon, authenticated;

create function public.watch_circle(circle uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
begin
  if not exists (
    select 1 from public.circle_members where circle_id = circle and user_id = uid
  ) then
    raise exception 'not_member' using errcode = '42501';
  end if;
  insert into public.location_watch (user_id, until)
  select m.user_id, now() + interval '2 minutes'
  from public.circle_members m
  where m.circle_id = circle and m.user_id <> uid
  on conflict (user_id) do update set until = excluded.until
    -- At most one write a minute per person, however many maps are open.
    where public.location_watch.until < now() + interval '1 minute';
end;
$$;
revoke all on function public.watch_circle(uuid) from public, anon;
grant execute on function public.watch_circle(uuid) to authenticated;

-- The upload: the same upsert as before (RLS and the keep-newest guard apply), plus until when
-- this person is watched (null: nobody).
create function public.push_location(
  lat double precision,
  lng double precision,
  accuracy_m real,
  speed_mps real,
  heading real,
  battery_level real,
  is_charging boolean,
  activity text,
  recorded_at timestamptz
) returns timestamptz
language plpgsql security invoker set search_path = '' as $$
declare
  uid uuid := auth.uid();
  watched timestamptz;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  insert into public.live_locations as l
    (user_id, lat, lng, accuracy_m, speed_mps, heading, battery_level, is_charging, activity,
     recorded_at)
  values
    (uid, push_location.lat, push_location.lng, push_location.accuracy_m, push_location.speed_mps,
     push_location.heading, push_location.battery_level, push_location.is_charging,
     push_location.activity, push_location.recorded_at)
  on conflict (user_id) do update set
    lat = excluded.lat, lng = excluded.lng, accuracy_m = excluded.accuracy_m,
    speed_mps = excluded.speed_mps, heading = excluded.heading,
    battery_level = excluded.battery_level, is_charging = excluded.is_charging,
    activity = excluded.activity, recorded_at = excluded.recorded_at;
  select greatest(
    (select w.until from public.location_watch w where w.user_id = uid and w.until > now()),
    (select max(k.expires_at) from public.location_links k
     where k.owner_id = uid and k.expires_at > now()))
  into watched;
  return watched;
end;
$$;
revoke all on function public.push_location(
  double precision, double precision, real, real, real, real, boolean, text, timestamptz
) from public, anon;
grant execute on function public.push_location(
  double precision, double precision, real, real, real, real, boolean, text, timestamptz
) to authenticated;
