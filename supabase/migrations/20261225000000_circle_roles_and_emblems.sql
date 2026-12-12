-- Circles: an owner, several admins, and an emblem (gradient, color, art or photo).
--
-- Roles
-- * Owner (circles.owner_id): the creator. Only the owner closes the circle and makes or
--   removes admins. If the owner leaves, the longest-standing admin becomes owner.
-- * Admins: rename, change the emblem, invite, and remove members, but never another admin.
-- * Members: see the circle and leave it.
--
-- Also closes a gap: admins could update any column of circles (created_by included).
-- Now the client may only update name and emblem.

-- ---------------------------------------------------------------------------------------------
-- 1. Owner
-- ---------------------------------------------------------------------------------------------
alter table public.circles add column owner_id uuid references public.profiles on delete set null;
update public.circles set owner_id = created_by;
-- A creator who already left hands the circle to the longest-standing admin (or member).
update public.circles c set owner_id = (
  select m.user_id from public.circle_members m
  where m.circle_id = c.id
  order by (m.role = 'admin') desc, m.joined_at, m.user_id
  limit 1
)
where not exists (
  select 1 from public.circle_members m where m.circle_id = c.id and m.user_id = c.owner_id
);
update public.circle_members m set role = 'admin'
  from public.circles c
  where c.id = m.circle_id and c.owner_id = m.user_id and m.role <> 'admin';
create index circles_owner_id_idx on public.circles (owner_id);

-- Any new circle starts owned by its creator, whatever inserted it.
create function private.default_circle_owner() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.owner_id := coalesce(new.owner_id, new.created_by);
  return new;
end;
$$;
revoke all on function private.default_circle_owner() from public;
create trigger circles_default_owner before insert on public.circles
  for each row execute function private.default_circle_owner();

create function private.is_circle_owner(c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.circles where id = c and owner_id = auth.uid());
$$;
revoke all on function private.is_circle_owner(uuid) from public;
grant execute on function private.is_circle_owner(uuid) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 2. Emblem: g:<n> gradient, s:#rrggbb color, a:<key> generated art, p:<circle>/<file> photo
-- ---------------------------------------------------------------------------------------------
alter table public.circles add column emblem text
  check (
    emblem is null
    or emblem ~ '^g:[0-9]{1,2}$'
    or emblem ~ '^s:#[0-9A-Fa-f]{6}$'
    or emblem ~ '^a:[a-z0-9-]{1,32}$'
    or (emblem ~ '^p:[0-9a-f-]{36}/[A-Za-z0-9._-]{1,80}$'
        and split_part(substr(emblem, 3), '/', 1) = id::text)
  );

revoke update on public.circles from authenticated;
grant update (name, emblem) on public.circles to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 3. Who may close the circle and remove whom
-- ---------------------------------------------------------------------------------------------
drop policy circles_delete on public.circles;
create policy circles_delete on public.circles for delete to authenticated
  using (owner_id = (select auth.uid()));

drop policy circle_members_delete on public.circle_members;
create policy circle_members_delete on public.circle_members for delete to authenticated
  using (
    user_id = (select auth.uid())
    or private.is_circle_owner(circle_id)
    or (role = 'member' and private.is_circle_admin(circle_id))
  );

-- ---------------------------------------------------------------------------------------------
-- 4. Creating sets the owner; leaving hands it over
-- ---------------------------------------------------------------------------------------------
create or replace function public.create_circle(name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  new_circle uuid;
  new_conversation uuid;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  insert into public.circles (name, created_by, owner_id)
    values (trim(name), uid, uid) returning id into new_circle;
  insert into public.circle_members (circle_id, user_id, role) values (new_circle, uid, 'admin');
  insert into public.conversations (kind, circle_id, created_by)
    values ('circle', new_circle, uid) returning id into new_conversation;
  insert into public.conversation_members (conversation_id, user_id) values (new_conversation, uid);
  return new_circle;
end;
$$;

create or replace function private.after_circle_member_deleted() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  heir uuid;
begin
  -- Losing the circle means losing its group chat too.
  delete from public.conversation_members cm
  using public.conversations c
  where c.id = cm.conversation_id
    and c.circle_id = old.circle_id
    and cm.user_id = old.user_id;

  -- Never leave a circle without an admin: promote the longest-standing member.
  if old.role = 'admin' and not exists (
    select 1 from public.circle_members where circle_id = old.circle_id and role = 'admin'
  ) then
    update public.circle_members set role = 'admin'
    where (circle_id, user_id) = (
      select circle_id, user_id from public.circle_members
      where circle_id = old.circle_id
      order by joined_at, user_id
      limit 1
    );
  end if;

  -- The owner left: the longest-standing admin takes over.
  if exists (select 1 from public.circles where id = old.circle_id and owner_id = old.user_id) then
    select user_id into heir from public.circle_members
      where circle_id = old.circle_id and role = 'admin'
      order by joined_at, user_id
      limit 1;
    update public.circles set owner_id = heir where id = old.circle_id;
  end if;

  -- An empty circle is deleted (its chat and invites go with it).
  if not exists (select 1 from public.circle_members where circle_id = old.circle_id) then
    delete from public.circles where id = old.circle_id;
  end if;

  return old;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 5. The owner makes or removes admins
-- ---------------------------------------------------------------------------------------------
create function public.set_circle_admin(circle uuid, member uuid, make_admin boolean)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_circle_owner(circle) then
    raise exception 'not_owner' using errcode = '42501';
  end if;
  if member = auth.uid() then
    raise exception 'owner_stays_admin' using errcode = '22023';
  end if;
  update public.circle_members
    set role = case when make_admin then 'admin' else 'member' end
    where circle_id = circle and user_id = member;
  if not found then
    raise exception 'not_a_member' using errcode = 'P0002';
  end if;
end;
$$;
revoke all on function public.set_circle_admin(uuid, uuid, boolean) from public, anon;
grant execute on function public.set_circle_admin(uuid, uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 6. Circle photos: public read (like avatars); admins write under circle-photos/<circle>/
-- ---------------------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('circle-photos', 'circle-photos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create function private.can_edit_circle_folder(folder text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.circle_members
    where circle_id::text = folder and user_id = auth.uid() and role = 'admin'
  );
$$;
revoke all on function private.can_edit_circle_folder(text) from public;
grant execute on function private.can_edit_circle_folder(text) to authenticated;

-- Listing (to clean up the previous photo) needs a select policy; reading the image itself
-- goes through the public URL.
create policy circle_photos_select on storage.objects for select to authenticated
  using (
    bucket_id = 'circle-photos' and private.can_edit_circle_folder((storage.foldername(name))[1])
  );
create policy circle_photos_insert on storage.objects for insert to authenticated
  with check (
    bucket_id = 'circle-photos' and private.can_edit_circle_folder((storage.foldername(name))[1])
  );
create policy circle_photos_update on storage.objects for update to authenticated
  using (
    bucket_id = 'circle-photos' and private.can_edit_circle_folder((storage.foldername(name))[1])
  )
  with check (
    bucket_id = 'circle-photos' and private.can_edit_circle_folder((storage.foldername(name))[1])
  );
create policy circle_photos_delete on storage.objects for delete to authenticated
  using (
    bucket_id = 'circle-photos' and private.can_edit_circle_folder((storage.foldername(name))[1])
  );
