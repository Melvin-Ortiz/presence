-- Places with arrival and departure notices, and live links for people without the app (D35).
-- The other new features (SOS, "Ya llegué", low battery) are location messages in the circle
-- chat with payload.event and need no schema change.

-- ---------------------------------------------------------------------------------------------
-- Places: mine only, each one tied to a circle I am in (its chat gets the notices).
-- ---------------------------------------------------------------------------------------------
create table public.places (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  circle_id uuid not null,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  radius_m integer not null default 150 check (radius_m between 50 and 1000),
  created_at timestamptz not null default now(),
  -- Leaving the circle removes my places for it.
  foreign key (circle_id, owner_id) references public.circle_members (circle_id, user_id)
    on delete cascade
);
create index places_owner_id_idx on public.places (owner_id);

/** Phones watch a limited number of areas (Android: 100 per app); 20 is plenty. */
create function private.places_left() returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) < 20 from public.places where owner_id = auth.uid();
$$;
revoke all on function private.places_left() from public;
grant execute on function private.places_left() to authenticated;

alter table public.places enable row level security;
create policy places_select on public.places for select to authenticated
  using (owner_id = (select auth.uid()));
create policy places_insert on public.places for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and private.is_circle_member(circle_id)
    and private.places_left()
  );
create policy places_update on public.places for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()) and private.is_circle_member(circle_id));
create policy places_delete on public.places for delete to authenticated
  using (owner_id = (select auth.uid()));

-- ---------------------------------------------------------------------------------------------
-- Live links: a secret link that shows my live location on the website until it expires.
-- ---------------------------------------------------------------------------------------------
create table public.location_links (
  token text primary key check (token ~ '^[0-9a-f]{64}$'),
  owner_id uuid not null references public.profiles on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index location_links_owner_id_idx on public.location_links (owner_id);

-- Only the owner reads and ends their links. They are created by create_location_link.
alter table public.location_links enable row level security;
create policy location_links_select on public.location_links for select to authenticated
  using (owner_id = (select auth.uid()));
create policy location_links_delete on public.location_links for delete to authenticated
  using (owner_id = (select auth.uid()));

-- A new link for 15 minutes to 24 hours. Two random UUIDs: 244 random bits, unguessable.
create function public.create_location_link(minutes integer)
returns table (token text, expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := private.require_uid();
  t text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  ends timestamptz;
begin
  if minutes is null or minutes < 15 or minutes > 1440 then
    raise exception 'invalid_duration' using errcode = '22023';
  end if;
  if (select count(*) from public.location_links l
      where l.owner_id = uid and l.expires_at > now()) >= 5 then
    raise exception 'too_many_links' using errcode = '54000';
  end if;
  -- Expired links are useless: clear them while here.
  delete from public.location_links l where l.owner_id = uid and l.expires_at <= now();
  ends := now() + make_interval(mins => minutes);
  insert into public.location_links (token, owner_id, expires_at) values (t, uid, ends);
  return query select t, ends;
end;
$$;

revoke execute on function public.create_location_link(integer) from public, anon;
grant execute on function public.create_location_link(integer) to authenticated;

-- What the website shows for a link: the first name and the live location, nothing else.
-- Paused for everyone: no location. Expired or unknown: no row.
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
  paused boolean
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
    not private.is_sharing(p.id)
  from public.location_links l
  join public.profiles p on p.id = l.owner_id
  left join public.live_locations ll on ll.user_id = l.owner_id
  where l.token = link and l.expires_at > now();
$$;

revoke execute on function public.shared_location(text) from public;
grant execute on function public.shared_location(text) to anon, authenticated;
