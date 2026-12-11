-- Monetization, ready but off (docs/MONETIZACION.md).
--
-- Nothing here charges anyone or shows an ad. Both switches start off:
-- * feature flag ads_enabled: the app may show ads (only with the person's consent).
-- * feature flag premium_enabled: premium limits apply. While off, everyone has everything.
-- Entitlements are written only by the server (a future payment webhook or an admin), never by
-- the app. No payment provider is connected and no key exists anywhere.

insert into public.feature_flags (key, description, enabled, rollout, variants) values
  ('ads_enabled', 'Mostrar anuncios a quien dio su consentimiento', false, 0, '{}'),
  ('premium_enabled', 'Aplicar los límites del plan gratis y vender Premium', false, 0, '{}')
on conflict (key) do nothing;

-- Ads consent: unknown until the person answers. Minors never get personalized ads.
alter table public.privacy_settings
  add column ads_consent text not null default 'unknown'
    check (ads_consent in ('unknown', 'personalized', 'non_personalized', 'none')),
  add column ads_consent_at timestamptz;
grant update (ads_consent, ads_consent_at) on public.privacy_settings to authenticated;

create function private.ads_consent_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.ads_consent is distinct from old.ads_consent then
    new.ads_consent_at := now();
    if new.ads_consent = 'personalized' and private.is_minor(new.user_id) then
      new.ads_consent := 'non_personalized';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function private.ads_consent_guard() from public;
create trigger privacy_settings_ads_consent before update on public.privacy_settings
  for each row execute function private.ads_consent_guard();

-- What each person paid for. One row per person; no row means the free plan.
create table public.entitlements (
  user_id uuid primary key references public.profiles on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'premium')),
  source text not null check (source in ('manual', 'promo', 'stripe')),
  status text not null default 'active' check (status in ('active', 'past_due', 'canceled')),
  current_period_end timestamptz,
  -- The provider's ids, for support only. Never card data.
  provider_customer text,
  provider_subscription text,
  updated_at timestamptz not null default now()
);
alter table public.entitlements enable row level security;
create policy "entitlements: read own" on public.entitlements
  for select to authenticated using (user_id = (select auth.uid()));
revoke insert, update, delete on public.entitlements from anon, authenticated;

-- My plan as the app should apply it right now.
create function public.my_plan() returns table (plan text, until timestamptz, premium_on boolean)
language sql stable security definer set search_path = '' as $$
  select
    case when e.status in ('active', 'past_due')
              and (e.current_period_end is null or e.current_period_end > now())
         then e.plan else 'free' end,
    e.current_period_end,
    coalesce((select f.enabled from public.feature_flags f where f.key = 'premium_enabled'), false)
  from (select private.require_uid() as uid) me
  left join public.entitlements e on e.user_id = me.uid;
$$;

-- Admins grant Premium by hand (gifts, testers, support). Payments would use the same table.
create function public.admin_grant_premium(person uuid, days integer default 30) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_admin();
  insert into public.entitlements (user_id, plan, source, status, current_period_end)
  values (person, 'premium', 'manual', 'active',
          case when days is null then null else now() + make_interval(days => days) end)
  on conflict (user_id) do update
    set plan = 'premium', source = 'manual', status = 'active',
        current_period_end = excluded.current_period_end, updated_at = now();
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['public.my_plan()', 'public.admin_grant_premium(uuid, integer)'] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$$;
