-- Circle detail redesign: an admin can revoke an invite code that has not been used yet.
-- Used codes stay (they record who joined with them) until the daily purge removes them.
create policy circle_invites_delete on public.circle_invites for delete to authenticated
  using (private.is_circle_admin(circle_id) and used_by is null);
