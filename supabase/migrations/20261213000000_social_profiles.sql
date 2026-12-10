-- Social network, phase 3: usernames, bios, profiles with visibility and people search
-- (docs/SOCIAL.md).
--
-- * Search only finds people who turned "Aparecer en búsquedas" on (off by default), who are
--   adults and who have no block with you. It never returns email or phone.
-- * Search is rate limited (anti scraping) and capped at 100 results per query.
-- * Minors (birth year under 18) can never be found in search, never have a public profile and
--   never receive message requests from strangers. The database enforces it.

create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;
-- Index maintenance on profiles runs as the person editing their profile. Supabase already
-- grants this; the local test database needs it.
grant usage on schema extensions to authenticated;

-- Lowercase without accents, so "nunez" finds "Núñez". Immutable wrapper (with the dictionary
-- named explicitly) so it can be indexed.
create function private.fold(t text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary, coalesce(t, '')));
$$;

-- ---------------------------------------------------------------------------------------------
-- 1. Profile columns
-- ---------------------------------------------------------------------------------------------
alter table public.profiles
  add column username text,
  add column username_changed_at timestamptz,
  add column bio text,
  add column birth_year smallint,
  -- 3-24 characters: lowercase letters, digits, dot and underscore; no dot at either end and
  -- never two dots in a row (the usual rules of Instagram-style handles).
  add constraint profiles_username_format check (
    username is null or (
      username ~ '^[a-z0-9._]{3,24}$'
      and username !~ '^\.' and username !~ '\.$' and username !~ '\.\.'
    )
  ),
  add constraint profiles_bio_length check (bio is null or char_length(bio) between 1 and 160),
  add constraint profiles_birth_year_range check (
    birth_year is null or birth_year between 1900 and 2100
  );

create unique index profiles_username_key on public.profiles (username);
create index profiles_username_trgm on public.profiles
  using gin (username extensions.gin_trgm_ops) where username is not null;
create index profiles_display_name_trgm on public.profiles
  using gin (private.fold(display_name) extensions.gin_trgm_ops);

create table private.reserved_usernames (name text primary key);
insert into private.reserved_usernames (name) values
  ('admin'), ('administrador'), ('soporte'), ('support'), ('ayuda'), ('help'),
  ('presence'), ('presenceapp'), ('quisoft'), ('quisoftone'), ('moderador'), ('moderacion'),
  ('moderator'), ('staff'), ('equipo'), ('team'), ('oficial'), ('official'), ('seguridad'),
  ('security'), ('root'), ('system'), ('sistema'), ('null'), ('undefined'), ('abuse'),
  ('abuso'), ('legal'), ('privacidad'), ('privacy'), ('info'), ('contacto'), ('api'), ('www');

-- We only ask for the birth year, so the age is known to within a year:
--   minor: under 18 this year for sure (current year - birth year < 18);
--   confirmed adult: 18 or older for sure (current year - birth year >= 19).
-- Someone who turns 18 this year is neither: no search until next year, no minor limits.
create function private.is_minor(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select extract(year from now())::int - birth_year < 18 from public.profiles where id = u),
    false
  );
$$;

create function private.is_confirmed_adult(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select extract(year from now())::int - birth_year >= 19 from public.profiles where id = u),
    false
  );
$$;

-- Guards the columns people edit themselves.
create function private.check_profile_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.username is distinct from old.username then
    if new.username is not null then
      new.username := lower(new.username);
      if exists (select 1 from private.reserved_usernames where name = new.username) then
        raise exception 'username_reserved' using errcode = '22023';
      end if;
    end if;
    if old.username is not null
       and old.username_changed_at > now() - interval '14 days' then
      raise exception 'username_cooldown' using errcode = '54000';
    end if;
    new.username_changed_at := now();
  else
    new.username_changed_at := old.username_changed_at;
  end if;
  -- The birth year is set once (support can correct it); nobody makes themselves older later.
  if old.birth_year is not null and new.birth_year is distinct from old.birth_year then
    raise exception 'birth_year_locked' using errcode = '42501';
  end if;
  if new.bio is not null then
    new.bio := nullif(btrim(new.bio), '');
  end if;
  return new;
end;
$$;
revoke all on function private.check_profile_update() from public;

create trigger profiles_before_update_social
  before update on public.profiles
  for each row execute function private.check_profile_update();

-- Minors: never discoverable, never public, no message requests from strangers.
create function private.enforce_minor_privacy() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_confirmed_adult(new.user_id) then
    if new.discoverable then
      raise exception 'search_requires_adult' using errcode = '42501';
    end if;
  end if;
  if private.is_minor(new.user_id) then
    if new.profile_visibility = 'public' then new.profile_visibility := 'friends'; end if;
    if new.message_policy = 'everyone' then new.message_policy := 'friends'; end if;
  end if;
  return new;
end;
$$;
revoke all on function private.enforce_minor_privacy() from public;

create trigger privacy_settings_minor_guard
  before insert or update on public.privacy_settings
  for each row execute function private.enforce_minor_privacy();

-- When someone sets a birth year that makes them a minor, tighten their settings at once.
create function private.after_birth_year_set() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.birth_year is distinct from old.birth_year and private.is_minor(new.id) then
    update public.privacy_settings
      set discoverable = false,
          profile_visibility = case when profile_visibility = 'public' then 'friends'
                                    else profile_visibility end,
          message_policy = case when message_policy = 'everyone' then 'friends'
                                else message_policy end
      where user_id = new.id;
  end if;
  return new;
end;
$$;
revoke all on function private.after_birth_year_set() from public;

create trigger profiles_after_birth_year
  after update of birth_year on public.profiles
  for each row execute function private.after_birth_year_set();

-- A minor never gets a message request from a stranger, whatever their settings say.
create or replace function private.message_permission(sender uuid, recipient uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when sender = recipient then 'closed'
    when private.is_blocked_between(sender, recipient) then 'blocked'
    when private.message_policy_of(recipient) = 'nobody' then 'closed'
    when private.are_friends(sender, recipient) or private.share_circle(sender, recipient)
      then 'allowed'
    when private.message_policy_of(recipient) = 'everyone' and not private.is_minor(recipient)
      then 'request'
    else 'closed'
  end;
$$;

revoke all on function private.is_minor(uuid) from public;
revoke all on function private.fold(text) from public;
grant execute on function private.fold(text) to authenticated;
revoke all on function private.is_confirmed_adult(uuid) from public;

-- ---------------------------------------------------------------------------------------------
-- 2. Username availability (rate limited with search: it also reveals whether a name exists)
-- ---------------------------------------------------------------------------------------------
create table private.search_log (
  user_id uuid not null references public.profiles (id) on delete cascade,
  searched_at timestamptz not null default now()
);
create index search_log_user_idx on private.search_log (user_id, searched_at);

-- 30 lookups a minute and 500 a day per person; more looks like scraping.
create function private.throttle_search(uid uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from private.search_log
      where user_id = uid and searched_at > now() - interval '1 minute') >= 30
     or (select count(*) from private.search_log
         where user_id = uid and searched_at > now() - interval '1 day') >= 500 then
    raise exception 'rate_limited' using errcode = '54000';
  end if;
  insert into private.search_log (user_id) values (uid);
end;
$$;
revoke all on function private.throttle_search(uuid) from public;

-- 'available' | 'taken' | 'reserved' | 'invalid' | 'mine'
create function public.username_status(name text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
  n text := lower(btrim(coalesce(name, '')));
begin
  if n !~ '^[a-z0-9._]{3,24}$' or n ~ '^\.' or n ~ '\.$' or n ~ '\.\.' then
    return 'invalid';
  end if;
  if exists (select 1 from private.reserved_usernames where reserved_usernames.name = n) then
    return 'reserved';
  end if;
  perform private.throttle_search(uid);
  if exists (select 1 from public.profiles where username = n and id = uid) then
    return 'mine';
  end if;
  if exists (select 1 from public.profiles where username = n) then
    return 'taken';
  end if;
  return 'available';
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 3. Profiles with visibility
-- ---------------------------------------------------------------------------------------------
-- Who sees what of someone's profile:
--   friends and circle mates: everything;
--   'public': everyone sees photo and bio;
--   'friends': others see name and username only;
--   'private': others cannot open the profile at all (not_found).
-- A block in either direction reads as not_found, like an account that does not exist.
create function public.get_profile(target uuid)
returns table (
  id uuid,
  username text,
  display_name text,
  avatar_url text,
  avatar_emoji text,
  color text,
  status_text text,
  bio text,
  visibility text,
  full_view boolean,
  relationship text,
  request_id uuid,
  mutual_friends integer,
  shared_circles integer,
  message_permission text
)
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
  p public.profiles;
  vis text;
  known boolean;
  is_full boolean;
  rel record;
begin
  select * into p from public.profiles where profiles.id = target;
  if not found or private.is_blocked_between(uid, target) and target <> uid then
    raise exception 'not_found' using errcode = '42501';
  end if;
  vis := coalesce(
    (select profile_visibility from public.privacy_settings where user_id = target), 'friends');
  known := target = uid or private.are_friends(uid, target) or private.share_circle(uid, target)
    or exists (
      select 1 from public.conversations c
      join public.conversation_members a on a.conversation_id = c.id and a.user_id = uid
      join public.conversation_members b on b.conversation_id = c.id and b.user_id = target
      where c.kind = 'direct'
    )
    or exists (
      select 1 from public.friendships f
      where f.status = 'pending'
        and least(f.requester_id, f.addressee_id) = least(uid, target)
        and greatest(f.requester_id, f.addressee_id) = greatest(uid, target)
    );
  if vis = 'private' and not known then
    raise exception 'not_found' using errcode = '42501';
  end if;
  is_full := target = uid or private.are_friends(uid, target) or private.share_circle(uid, target)
    or vis = 'public';
  select * into rel from public.relationship_with(target);

  return query select
    p.id, p.username, p.display_name,
    case when is_full then p.avatar_url end,
    case when is_full then p.avatar_emoji end,
    p.color,
    case when is_full then p.status_text end,
    case when is_full then p.bio end,
    vis,
    is_full,
    case when target = uid then 'me' else rel.state end,
    rel.request_id,
    (select count(*)::int from private.my_friends() mf where private.are_friends(mf, target)),
    (select count(*)::int from public.circle_members a
       join public.circle_members b using (circle_id)
      where a.user_id = uid and b.user_id = target),
    case when target = uid then 'closed' else private.message_permission(uid, target) end;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 4. People search
-- ---------------------------------------------------------------------------------------------
-- Partial match on username and display name (accent and case insensitive through lower()):
-- username prefix first, then name prefix, then trigram similarity. 20 per page, at most 5
-- pages. Only discoverable adults without a block; never me.
create function public.search_people(query text, page integer default 0)
returns table (
  id uuid,
  username text,
  display_name text,
  avatar_url text,
  avatar_emoji text,
  color text,
  mutual_friends integer,
  relationship text
)
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_uid();
  q text := private.fold(btrim(coalesce(query, '')));
  handle text;
begin
  q := regexp_replace(q, '\s+', ' ', 'g');
  handle := ltrim(q, '@');
  if char_length(handle) < 2 or char_length(handle) > 40 then
    return;
  end if;
  if page < 0 or page > 4 then
    return;
  end if;
  perform private.throttle_search(uid);

  return query
  with hits as (
    select p.id, p.username, p.display_name, p.avatar_url, p.avatar_emoji, p.color,
      s.profile_visibility,
      case
        when p.username = handle then 0
        when p.username like replace(replace(handle, '_', '\_'), '%', '\%') || '%' then 1
        when private.fold(p.display_name) like replace(replace(q, '_', '\_'), '%', '\%') || '%' then 2
        else 3
      end as rank,
      greatest(
        extensions.similarity(coalesce(p.username, ''), handle),
        extensions.similarity(private.fold(p.display_name), q)
      ) as score
    from public.profiles p
    join public.privacy_settings s on s.user_id = p.id
    where s.discoverable
      and s.profile_visibility <> 'private'
      and p.id <> uid
      and private.is_confirmed_adult(p.id)
      and not private.is_blocked_between(uid, p.id)
      and (
        p.username like replace(replace(handle, '_', '\_'), '%', '\%') || '%'
        or private.fold(p.display_name) like '%' || replace(replace(q, '_', '\_'), '%', '\%') || '%'
        or extensions.similarity(coalesce(p.username, ''), handle) > 0.3
        or extensions.similarity(private.fold(p.display_name), q) > 0.3
      )
  )
  select h.id, h.username, h.display_name,
    case when h.profile_visibility = 'public' then h.avatar_url end,
    case when h.profile_visibility = 'public' then h.avatar_emoji end,
    h.color,
    (select count(*)::int from private.my_friends() mf where private.are_friends(mf, h.id)),
    (select r.state from public.relationship_with(h.id) r)
  from hits h
  order by h.rank, h.score desc, h.display_name, h.id
  limit 20 offset page * 20;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'public.username_status(text)',
    'public.get_profile(uuid)',
    'public.search_people(text, integer)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 5. Daily purge: everything from before, plus the search log
-- ---------------------------------------------------------------------------------------------
create or replace function private.purge_old_data() returns void
language sql security definer set search_path = '' as $$
  delete from public.location_history where recorded_at < now() - interval '7 days';
  delete from public.circle_invites where expires_at < now() - interval '1 day';
  delete from private.join_attempts where attempted_at < now() - interval '1 day';
  delete from private.friend_request_log where sent_at < now() - interval '1 day';
  delete from private.message_request_log where sent_at < now() - interval '1 day';
  delete from private.search_log where searched_at < now() - interval '1 day';
  delete from public.friendships
    where status = 'rejected' and responded_at < now() - interval '7 days';
  delete from public.circle_requests where created_at < now() - interval '30 days';
$$;
revoke all on function private.purge_old_data() from public, authenticated;
