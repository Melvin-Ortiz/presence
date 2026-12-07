-- Presence: initial schema (phase 0).
-- Every table has RLS enabled and its policies in this same migration.
-- Helper functions live in the `private` schema so they are not exposed through the Data API.
-- Write paths that must bypass RLS (create_circle, join_circle, ...) arrive as RPCs in phase 1.

create schema if not exists private;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  avatar_url text,
  color text not null default '#4F46E5' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  sharing_paused_until timestamptz, -- null = sharing; 'infinity' = paused indefinitely
  permission_status jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table public.circles (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  created_by uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now()
);

create table public.circle_members (
  circle_id uuid references public.circles on delete cascade,
  user_id uuid references public.profiles on delete cascade,
  role text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz not null default now(),
  primary key (circle_id, user_id)
);
create index circle_members_user_id_idx on public.circle_members (user_id);

create table public.circle_invites (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles on delete cascade,
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  created_by uuid not null references public.profiles on delete cascade,
  expires_at timestamptz not null default now() + interval '48 hours',
  used_by uuid references public.profiles on delete set null,
  used_at timestamptz
);
create index circle_invites_circle_id_idx on public.circle_invites (circle_id);

create table public.live_locations (
  user_id uuid primary key references public.profiles on delete cascade,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  accuracy_m real check (accuracy_m >= 0),
  speed_mps real,
  heading real,
  battery_level real check (battery_level between 0 and 1),
  is_charging boolean,
  activity text,
  recorded_at timestamptz not null,
  updated_at timestamptz not null default now()
);

create table public.location_history (
  id bigserial primary key,
  user_id uuid not null references public.profiles on delete cascade,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  accuracy_m real check (accuracy_m >= 0),
  recorded_at timestamptz not null
);
create index location_history_user_recorded_idx on public.location_history (user_id, recorded_at desc);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('direct', 'group', 'circle')),
  circle_id uuid unique references public.circles on delete cascade,
  title text check (char_length(title) <= 60),
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now(),
  last_message_at timestamptz,
  check ((kind = 'circle') = (circle_id is not null))
);

create table public.conversation_members (
  conversation_id uuid references public.conversations on delete cascade,
  user_id uuid references public.profiles on delete cascade,
  last_read_at timestamptz,
  muted boolean not null default false,
  primary key (conversation_id, user_id)
);
create index conversation_members_user_id_idx on public.conversation_members (user_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations on delete cascade,
  sender_id uuid not null references public.profiles on delete cascade,
  kind text not null default 'text' check (kind in ('text', 'location', 'image')),
  body text check (char_length(body) <= 4000),
  payload jsonb,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  deleted_at timestamptz
);
create index messages_conversation_created_idx on public.messages (conversation_id, created_at desc);
create index messages_sender_id_idx on public.messages (sender_id);

-- Secret per-user ntfy topic: only its owner may read it (docs/09-decisiones.md, D11).
create table public.notification_settings (
  user_id uuid primary key references public.profiles on delete cascade,
  ntfy_topic text not null unique default ('presence-' || gen_random_uuid()::text),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Helper functions (security definer avoids RLS recursion)
-- ---------------------------------------------------------------------------

create function private.is_circle_member(c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.circle_members where circle_id = c and user_id = auth.uid()
  );
$$;

create function private.is_circle_admin(c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.circle_members
    where circle_id = c and user_id = auth.uid() and role = 'admin'
  );
$$;

create function private.shares_circle_with(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.circle_members a
    join public.circle_members b using (circle_id)
    where a.user_id = auth.uid() and b.user_id = other
  );
$$;

create function private.is_sharing(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = u and (sharing_paused_until is null or sharing_paused_until <= now())
  );
$$;

create function private.is_conversation_member(c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.conversation_members where conversation_id = c and user_id = auth.uid()
  );
$$;

revoke all on all functions in schema private from public;
grant execute on all functions in schema private to authenticated;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

-- Never replace a newer location with an older one (also enforced client-side).
create function private.keep_newest_live_location() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.recorded_at <= old.recorded_at then
    return old;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

create trigger live_locations_keep_newest
  before update on public.live_locations
  for each row execute function private.keep_newest_live_location();

-- Create the profile and the secret ntfy topic for every new auth user.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(
      coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
        nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
        'Persona'
      ),
      40
    )
  );
  insert into public.notification_settings (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.circles enable row level security;
alter table public.circle_members enable row level security;
alter table public.circle_invites enable row level security;
alter table public.live_locations enable row level security;
alter table public.location_history enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.notification_settings enable row level security;

-- profiles
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.shares_circle_with(id));
create policy profiles_insert on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy profiles_delete on public.profiles for delete to authenticated
  using (id = (select auth.uid()));

-- circles
create policy circles_select on public.circles for select to authenticated
  using (private.is_circle_member(id));
create policy circles_insert on public.circles for insert to authenticated
  with check (created_by = (select auth.uid()));
create policy circles_update on public.circles for update to authenticated
  using (private.is_circle_admin(id)) with check (private.is_circle_admin(id));
create policy circles_delete on public.circles for delete to authenticated
  using (private.is_circle_admin(id));

-- circle_members: inserts only through RPCs (phase 1)
create policy circle_members_select on public.circle_members for select to authenticated
  using (private.is_circle_member(circle_id));
create policy circle_members_delete on public.circle_members for delete to authenticated
  using (user_id = (select auth.uid()) or private.is_circle_admin(circle_id));

-- circle_invites: redeemed only through RPC (phase 1)
create policy circle_invites_select on public.circle_invites for select to authenticated
  using (private.is_circle_admin(circle_id));
create policy circle_invites_insert on public.circle_invites for insert to authenticated
  with check (private.is_circle_admin(circle_id) and created_by = (select auth.uid()));

-- live_locations: visible to circle-mates only while the owner is not paused
create policy live_locations_select on public.live_locations for select to authenticated
  using (
    user_id = (select auth.uid())
    or (private.shares_circle_with(user_id) and private.is_sharing(user_id))
  );
create policy live_locations_insert on public.live_locations for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy live_locations_update on public.live_locations for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy live_locations_delete on public.live_locations for delete to authenticated
  using (user_id = (select auth.uid()));

-- location_history: owner only (v1 has no route view; least privilege)
create policy location_history_select on public.location_history for select to authenticated
  using (user_id = (select auth.uid()));
create policy location_history_insert on public.location_history for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy location_history_delete on public.location_history for delete to authenticated
  using (user_id = (select auth.uid()));

-- conversations: created only through RPCs (phase 1/4)
create policy conversations_select on public.conversations for select to authenticated
  using (private.is_conversation_member(id));

-- conversation_members: each person may only update their own read marker / mute
create policy conversation_members_select on public.conversation_members for select
  to authenticated using (private.is_conversation_member(conversation_id));
create policy conversation_members_update on public.conversation_members for update
  to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke update on public.conversation_members from authenticated, anon;
grant update (last_read_at, muted) on public.conversation_members to authenticated;

-- messages
create policy messages_select on public.messages for select to authenticated
  using (private.is_conversation_member(conversation_id));
create policy messages_insert on public.messages for insert to authenticated
  with check (sender_id = (select auth.uid()) and private.is_conversation_member(conversation_id));
create policy messages_update on public.messages for update to authenticated
  using (sender_id = (select auth.uid())) with check (sender_id = (select auth.uid()));
create policy messages_delete on public.messages for delete to authenticated
  using (sender_id = (select auth.uid()));
revoke update on public.messages from authenticated, anon;
grant update (body, payload, edited_at, deleted_at) on public.messages to authenticated;

-- notification_settings: owner only
create policy notification_settings_select on public.notification_settings for select
  to authenticated using (user_id = (select auth.uid()));
create policy notification_settings_update on public.notification_settings for update
  to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- The anon role never needs table access in Presence.
revoke all on all tables in schema public from anon;

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------

alter publication supabase_realtime add table
  public.live_locations, public.messages, public.conversation_members;
