-- Expo push tokens for direct notifications on Android (docs/PUSH-ANDROID.md). A person can have
-- a few devices. The table is closed to clients: they register and remove their own token only
-- through the two functions below, and the Edge Functions read it with the admin key.
create table public.push_tokens (
  token text primary key check (token ~ '^Expo(nent)?PushToken\[[^\]]{8,200}\]$'),
  user_id uuid not null references public.profiles on delete cascade,
  platform text not null default 'android' check (platform = 'android'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index push_tokens_user_idx on public.push_tokens (user_id, updated_at desc);
alter table public.push_tokens enable row level security;
revoke all on public.push_tokens from anon, authenticated;

-- Save or refresh this device's token. A token that belonged to another account (someone signed
-- out and another signed in on the same phone) moves to the new account. At most 5 devices per
-- person: the least recently refreshed ones go.
create function public.register_push_token(device_token text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_uid();
begin
  if device_token is null or device_token !~ '^Expo(nent)?PushToken\[[^\]]{8,200}\]$' then
    raise exception 'invalid_token' using errcode = '22023';
  end if;
  insert into public.push_tokens (token, user_id) values (device_token, uid)
    on conflict on constraint push_tokens_pkey do update set user_id = uid, updated_at = now();
  delete from public.push_tokens
    where user_id = uid
      and token not in (select p.token from public.push_tokens p
                        where p.user_id = uid order by p.updated_at desc limit 5);
end;
$$;

-- Forget this device's token (the person turned direct notifications off or signed out).
create function public.unregister_push_token(device_token text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_tokens where push_tokens.token = device_token
    and user_id = private.require_uid();
$$;

revoke all on function public.register_push_token(text) from public, anon;
grant execute on function public.register_push_token(text) to authenticated;
revoke all on function public.unregister_push_token(text) from public, anon;
grant execute on function public.unregister_push_token(text) to authenticated;
