-- Admin user list: who is registered, when they joined and when they were last seen.
-- Admins only (private.require_admin). Returns account basics only: no locations, messages or
-- event history. last_active comes from private.active_days, which only counts people whose
-- analytics are on.
create function public.admin_users(
  max_rows integer default 100,
  skip integer default 0
) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  n integer := least(greatest(coalesce(max_rows, 100), 1), 200);
  o integer := greatest(coalesce(skip, 0), 0);
begin
  perform private.require_admin();
  return jsonb_build_object(
    'total', (select count(*) from public.profiles),
    'users', (
      select coalesce(jsonb_agg(row_to_json(r)::jsonb order by r.created_at desc), '[]'::jsonb)
      from (
        select p.id,
          p.display_name,
          p.username,
          u.email,
          p.created_at,
          u.last_sign_in_at,
          (select max(a.day) from private.active_days a where a.user_id = p.id) as last_active,
          exists (select 1 from private.admins m where m.user_id = p.id) as is_admin
        from public.profiles p
        join auth.users u on u.id = p.id
        order by p.created_at desc
        limit n offset o
      ) r
    )
  );
end;
$$;
revoke all on function public.admin_users(integer, integer) from public, anon;
grant execute on function public.admin_users(integer, integer) to authenticated;
