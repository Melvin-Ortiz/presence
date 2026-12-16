-- Family mode fixes (D37), found while testing: a role-less invite could open a family circle
-- without restrictions, and a pause for everyone set before joining hid the minor.

create or replace function public.join_family_circle(code text, accepted boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  invite public.circle_invites%rowtype;
  circle_conversation uuid;
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  -- 10 wrong codes in 15 minutes locks joining for the rest of that window.
  if (
    select count(*) from private.join_attempts a
    where a.user_id = uid and a.attempted_at > now() - interval '15 minutes'
  ) >= 10 then
    raise exception 'too_many_attempts' using errcode = 'P0001',
      hint = 'Demasiados intentos. Espera 15 minutos.';
  end if;

  select * into invite from public.circle_invites i
  where i.code = upper(regexp_replace(join_family_circle.code, '\s', '', 'g'))
  for update;

  if not found or invite.used_at is not null or invite.expires_at <= now() then
    delete from private.join_attempts a
      where a.user_id = uid and a.attempted_at < now() - interval '1 day';
    insert into private.join_attempts (user_id) values (uid);
    return null; -- invalid_invite
  end if;

  if exists (
    select 1 from public.circle_members where circle_id = invite.circle_id and user_id = uid
  ) then
    return invite.circle_id; -- already a member: do not burn the code
  end if;

  -- A family circle is joined only with a role: a role-less invite would skip every rule.
  if invite.family_role is null and exists (
    select 1 from public.circles where id = invite.circle_id and kind = 'family'
  ) then
    raise exception 'invalid_invite' using errcode = '22023';
  end if;
  if invite.family_role = 'child' and not private.is_minor(uid) then
    raise exception 'family_child_must_be_minor' using errcode = '42501';
  end if;
  if invite.family_role = 'guardian' and not private.is_known_adult(uid) then
    raise exception 'family_guardian_must_be_adult' using errcode = '42501';
  end if;
  -- A block between the minor and a guardian would hide the location silently: refuse.
  if invite.family_role is not null and exists (
    select 1 from public.circle_members m
    where m.circle_id = invite.circle_id and m.family_role is not null
      and m.family_role <> invite.family_role
      and private.is_blocked_between(uid, m.user_id)
  ) then
    raise exception 'family_blocked' using errcode = '42501';
  end if;
  if invite.family_role is not null and not accepted then
    raise exception 'family_consent_needed' using errcode = 'P0001', hint = invite.family_role;
  end if;

  update public.circle_invites set used_by = uid, used_at = now() where id = invite.id;
  insert into public.circle_members (circle_id, user_id, role, family_role, family_consent_at)
    values (invite.circle_id, uid,
            case when invite.family_role = 'guardian' then 'admin' else 'member' end,
            invite.family_role,
            case when invite.family_role is not null then now() end);

  -- A pause for everyone set before joining would hide the minor from the guardians.
  if invite.family_role = 'child' then
    update public.profiles set sharing_paused_until = null
      where id = uid and sharing_paused_until is not null;
  end if;
  update public.profiles set id = id where id = uid;

  select id into circle_conversation from public.conversations where circle_id = invite.circle_id;
  insert into public.conversation_members (conversation_id, user_id)
    values (circle_conversation, uid)
    on conflict do nothing;

  return invite.circle_id;
end;
$$;
revoke all on function public.join_family_circle(text, boolean) from public, anon;
grant execute on function public.join_family_circle(text, boolean) to authenticated;
