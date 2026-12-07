-- Presence: phase 1 (accounts and circles).
-- RPCs to create circles, invite and join; membership clean-up; avatars bucket.

-- ---------------------------------------------------------------------------
-- Fix: deleting the account of a circle's creator must not delete the circle
-- for everyone else. Keep the circle and forget who created it.
-- ---------------------------------------------------------------------------
alter table public.circles alter column created_by drop not null;
alter table public.circles drop constraint circles_created_by_fkey;
alter table public.circles
  add constraint circles_created_by_fkey foreign key (created_by)
  references public.profiles on delete set null;

-- ---------------------------------------------------------------------------
-- Membership clean-up (runs for leave, expel and account deletion alike)
-- ---------------------------------------------------------------------------
create function private.after_circle_member_deleted() returns trigger
language plpgsql security definer set search_path = '' as $$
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

  -- An empty circle is deleted (its chat and invites go with it).
  if not exists (select 1 from public.circle_members where circle_id = old.circle_id) then
    delete from public.circles where id = old.circle_id;
  end if;

  return old;
end;
$$;

create trigger circle_members_after_delete
  after delete on public.circle_members
  for each row execute function private.after_circle_member_deleted();

-- ---------------------------------------------------------------------------
-- RPCs (security definer: they write rows clients cannot write directly)
-- ---------------------------------------------------------------------------

create function public.create_circle(name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  new_circle uuid;
  new_conversation uuid;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  insert into public.circles (name, created_by) values (trim(name), uid) returning id into new_circle;
  insert into public.circle_members (circle_id, user_id, role) values (new_circle, uid, 'admin');
  insert into public.conversations (kind, circle_id, created_by)
    values ('circle', new_circle, uid) returning id into new_conversation;
  insert into public.conversation_members (conversation_id, user_id) values (new_conversation, uid);
  return new_circle;
end;
$$;

-- Six characters without ambiguous ones (no 0/O, 1/I): 32 symbols, ~1e9 codes.
create function public.create_invite(circle uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea;
  new_code text;
begin
  if not private.is_circle_admin(circle) then
    raise exception 'not_circle_admin' using errcode = '42501';
  end if;

  loop
    bytes := uuid_send(gen_random_uuid());
    new_code := '';
    for i in 0..5 loop
      new_code := new_code || substr(alphabet, (get_byte(bytes, i) % 32) + 1, 1);
    end loop;
    begin
      insert into public.circle_invites (circle_id, code, created_by)
        values (circle, new_code, auth.uid());
      return new_code;
    exception when unique_violation then
      -- extremely unlikely collision: try another code
    end;
  end loop;
end;
$$;

create function public.join_circle(code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  invite public.circle_invites%rowtype;
  circle_conversation uuid;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select * into invite from public.circle_invites i
  where i.code = upper(regexp_replace(join_circle.code, '\s', '', 'g'))
  for update;

  if not found or invite.used_at is not null or invite.expires_at <= now() then
    raise exception 'invalid_invite' using errcode = 'P0001',
      hint = 'El código no existe, ya se usó o caducó.';
  end if;

  if exists (
    select 1 from public.circle_members where circle_id = invite.circle_id and user_id = uid
  ) then
    return invite.circle_id; -- already a member: do not burn the code
  end if;

  update public.circle_invites set used_by = uid, used_at = now() where id = invite.id;
  insert into public.circle_members (circle_id, user_id, role) values (invite.circle_id, uid, 'member');

  select id into circle_conversation from public.conversations where circle_id = invite.circle_id;
  insert into public.conversation_members (conversation_id, user_id)
    values (circle_conversation, uid)
    on conflict do nothing;

  return invite.circle_id;
end;
$$;

create function public.leave_circle(circle uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.circle_members where circle_id = circle and user_id = auth.uid();
end;
$$;

revoke execute on function public.create_circle(text) from public, anon;
revoke execute on function public.create_invite(uuid) from public, anon;
revoke execute on function public.join_circle(text) from public, anon;
revoke execute on function public.leave_circle(uuid) from public, anon;
grant execute on function public.create_circle(text) to authenticated;
grant execute on function public.create_invite(uuid) to authenticated;
grant execute on function public.join_circle(text) to authenticated;
grant execute on function public.leave_circle(uuid) to authenticated;

-- Circles are created only through create_circle (it also adds the admin and the chat).
drop policy circles_insert on public.circles;

-- ---------------------------------------------------------------------------
-- Storage: avatars (public read; each person writes only under avatars/<uid>/)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy avatars_insert_own on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy avatars_update_own on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy avatars_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
