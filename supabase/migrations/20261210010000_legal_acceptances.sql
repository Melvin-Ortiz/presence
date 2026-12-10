-- Copyright © 2026 Quisoft One. Todos los derechos reservados.
-- Presence: acceptance of the legal documents (src/legal/documents.ts).
-- One row per person, document and version, stamped with the server's time. Rows are never
-- updated or deleted by clients: a new version means a new row. At sign-up the app sends the
-- accepted versions in the user metadata ({"legal": {"terminos": "1.0", ...}}) and a trigger
-- records them, so the account and its consent are created together. Later acceptances (a new
-- version) are inserted by the app itself. They go away with the account (cascade).

create table public.legal_acceptances (
  user_id uuid not null references public.profiles on delete cascade,
  document text not null check (document in (
    'terminos', 'privacidad', 'almacenamiento', 'uso-aceptable',
    'propiedad-intelectual', 'permisos', 'eliminacion', 'menores'
  )),
  version text not null check (version ~ '^[0-9]{1,3}\.[0-9]{1,3}$'),
  accepted_at timestamptz not null default now(),
  primary key (user_id, document, version)
);

alter table public.legal_acceptances enable row level security;

create policy legal_acceptances_select on public.legal_acceptances
  for select to authenticated using (user_id = (select auth.uid()));
create policy legal_acceptances_insert on public.legal_acceptances
  for insert to authenticated with check (user_id = (select auth.uid()));
-- No update or delete policy: an acceptance is a record, not a setting.

revoke all on public.legal_acceptances from anon, authenticated;
grant select on public.legal_acceptances to authenticated;
grant insert (user_id, document, version) on public.legal_acceptances to authenticated;

-- The time of acceptance is the server's, never the client's.
create function private.stamp_legal_acceptance() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.accepted_at := now();
  return new;
end;
$$;
revoke all on function private.stamp_legal_acceptance() from public;

create trigger legal_acceptances_stamp
  before insert on public.legal_acceptances
  for each row execute function private.stamp_legal_acceptance();

-- Sign-up: record the versions accepted in the registration form. Runs after
-- on_auth_user_created (triggers fire in name order), so the profile already exists.
-- Unknown documents or malformed versions are ignored rather than blocking the sign-up;
-- the app then asks for acceptance before letting the person in.
create function private.record_signup_acceptances() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  accepted jsonb := new.raw_user_meta_data -> 'legal';
begin
  if jsonb_typeof(accepted) = 'object' then
    insert into public.legal_acceptances (user_id, document, version)
    select new.id, d.key, d.value
    from jsonb_each_text(accepted) d
    where d.key in (
        'terminos', 'privacidad', 'almacenamiento', 'uso-aceptable',
        'propiedad-intelectual', 'permisos', 'eliminacion', 'menores'
      )
      and d.value ~ '^[0-9]{1,3}\.[0-9]{1,3}$'
    on conflict do nothing;
  end if;
  return new;
end;
$$;
revoke all on function private.record_signup_acceptances() from public;

create trigger on_auth_user_legal
  after insert on auth.users
  for each row execute function private.record_signup_acceptances();
