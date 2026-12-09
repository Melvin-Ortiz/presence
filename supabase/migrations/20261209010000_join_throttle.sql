-- Presence: limit failed invite-code guesses per account.
-- Joining a circle reveals live locations, and join_circle could be called in a loop to guess
-- the 6-character codes (31^6 combinations, valid 48 h). A raised exception rolls back the
-- whole call, so a failed attempt is recorded and join_circle returns null instead of raising
-- invalid_invite; the app turns null into the same "invalid code" message.

create table private.join_attempts (
  user_id uuid not null references auth.users on delete cascade,
  attempted_at timestamptz not null default now()
);
create index join_attempts_user_time on private.join_attempts (user_id, attempted_at);
-- private schema: no grants to anon or authenticated, only security definer functions use it.

create or replace function public.join_circle(code text) returns uuid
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
  where i.code = upper(regexp_replace(join_circle.code, '\s', '', 'g'))
  for update;

  if not found or invite.used_at is not null or invite.expires_at <= now() then
    delete from private.join_attempts a
      where a.user_id = uid and a.attempted_at < now() - interval '1 day';
    insert into private.join_attempts (user_id) values (uid);
    return null; -- invalid_invite (see the header)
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

-- Old attempts also go in the daily purge.
create or replace function private.purge_old_data() returns void
language sql security definer set search_path = '' as $$
  delete from public.location_history where recorded_at < now() - interval '7 days';
  delete from public.circle_invites where expires_at < now() - interval '1 day';
  delete from private.join_attempts where attempted_at < now() - interval '1 day';
$$;
