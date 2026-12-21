-- Live link page in real time (site/ver/): every new position of someone with an active link
-- goes straight to the page over Realtime, as it does to the app's maps, instead of the page
-- asking every 5 seconds. The page also gets what it needs to look like the app's map pin
-- (photo or illustrated avatar, initials, color) and how the person moves.
--
-- Privacy: the topic is 'link:' plus the SHA-256 of the token, so only whoever holds the link
-- can name it, and the policy lets the website (anon) join only the topic of a link that is
-- still active. Nothing is sent while the person pauses or after the link ends. The first name
-- only, as before; initials are the first letter of the first two words of the name.

-- ---------------------------------------------------------------------------------------------
-- 1. The topic of each link, stored so the policy and the trigger do not hash on every check.
-- ---------------------------------------------------------------------------------------------
alter table public.location_links
  add column topic text generated always as ('link:' || encode(sha256(token::bytea), 'hex')) stored;
create index location_links_topic_idx on public.location_links (topic);

-- ---------------------------------------------------------------------------------------------
-- 2. What the page shows. Same rows as before plus the look of the pin and the movement.
-- ---------------------------------------------------------------------------------------------
drop function public.shared_location(text);
create function public.shared_location(link text)
returns table (
  display_name text,
  avatar_emoji text,
  color text,
  lat double precision,
  lng double precision,
  accuracy_m double precision,
  recorded_at timestamptz,
  expires_at timestamptz,
  paused boolean,
  initials text,
  avatar_url text,
  speed_mps double precision,
  heading double precision
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    split_part(p.display_name, ' ', 1),
    p.avatar_emoji,
    p.color,
    case when private.is_sharing(p.id) then ll.lat::double precision end,
    case when private.is_sharing(p.id) then ll.lng::double precision end,
    case when private.is_sharing(p.id) then ll.accuracy_m::double precision end,
    case when private.is_sharing(p.id) then ll.recorded_at end,
    l.expires_at,
    not private.is_sharing(p.id),
    upper(left(split_part(btrim(p.display_name), ' ', 1), 1)
      || left(split_part(btrim(p.display_name), ' ', 2), 1)),
    p.avatar_url,
    case when private.is_sharing(p.id) then ll.speed_mps::double precision end,
    case when private.is_sharing(p.id) then ll.heading::double precision end
  from public.location_links l
  join public.profiles p on p.id = l.owner_id
  left join public.live_locations ll on ll.user_id = l.owner_id
  where l.token = link and l.expires_at > now();
$$;
revoke execute on function public.shared_location(text) from public;
grant execute on function public.shared_location(text) to anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- 3. Each new position also goes to the topic of each active link of that person.
-- ---------------------------------------------------------------------------------------------
create function private.broadcast_live_link() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  t text;
  payload jsonb;
begin
  -- A Realtime problem must never lose the upload itself: the page also asks now and then.
  begin
    if not private.is_sharing(new.user_id) then
      return null;
    end if;
    payload := jsonb_build_object(
      'lat', new.lat, 'lng', new.lng, 'accuracy_m', new.accuracy_m,
      'speed_mps', new.speed_mps, 'heading', new.heading, 'recorded_at', new.recorded_at);
    for t in
      select k.topic from public.location_links k
      where k.owner_id = new.user_id and k.expires_at > now()
    loop
      perform realtime.send(payload, 'location', t, true);
    end loop;
  exception when others then
    raise warning 'broadcast_live_link: %', sqlerrm;
  end;
  return null;
end;
$$;
revoke all on function private.broadcast_live_link() from public;

create trigger live_locations_link_insert
  after insert on public.live_locations
  for each row execute function private.broadcast_live_link();
create trigger live_locations_link_update
  after update on public.live_locations
  for each row when (new.recorded_at is distinct from old.recorded_at)
  execute function private.broadcast_live_link();

-- ---------------------------------------------------------------------------------------------
-- 4. The website joins the topic of an active link, and only that.
-- ---------------------------------------------------------------------------------------------
create function private.is_active_link_topic(t text) returns boolean
language sql stable security definer set search_path = '' as $$
  select t like 'link:%' and exists (
    select 1 from public.location_links k where k.topic = t and k.expires_at > now());
$$;
revoke all on function private.is_active_link_topic(text) from public;
grant execute on function private.is_active_link_topic(text) to anon, authenticated;
grant usage on schema private to anon;

create policy presence_live_link_topic on realtime.messages for select to anon, authenticated
  using (private.is_active_link_topic(realtime.topic()));
