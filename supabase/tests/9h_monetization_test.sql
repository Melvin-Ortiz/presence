-- Monetization: switches start off, entitlements are server-only, ads consent rules.
-- Fixtures: Ana (a, admin), Beto (b), Eva (e).
create function pg_temp.act_as(u uuid) returns void language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claim.sub', u::text, true);
end;
$$;
create function pg_temp.expect(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is distinct from true then raise exception 'FAIL: %', msg; end if;
  raise notice 'ok - %', msg;
end;
$$;
create function pg_temp.expect_error(stmt text, pattern text, msg text) returns void
language plpgsql as $$
begin
  execute stmt;
  raise exception 'FAIL: % (no error raised)', msg;
exception when others then
  if sqlerrm like 'FAIL:%' then raise; end if;
  if sqlerrm not like pattern then raise exception 'FAIL: % (got %)', msg, sqlerrm; end if;
  raise notice 'ok - % (%)', msg, sqlerrm;
end;
$$;

begin;
select pg_temp.expect(
  (select count(*) from public.feature_flags
   where key in ('ads_enabled', 'premium_enabled') and not enabled) = 2,
  'ads and premium start switched off');

insert into private.admins (user_id) values ('00000000-0000-0000-0000-00000000000a')
  on conflict do nothing;

-- Free by default.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select plan from public.my_plan()) = 'free', 'no entitlement means free');
select pg_temp.expect((select premium_on from public.my_plan()) = false,
  'the app is told premium is off');

-- Nobody writes their own entitlement.
select pg_temp.expect_error(
  $$insert into public.entitlements (user_id, plan, source)
    values ('00000000-0000-0000-0000-00000000000b', 'premium', 'promo')$$,
  '%permission denied%', 'people cannot give themselves premium');
select pg_temp.expect_error(
  $$select public.admin_grant_premium('00000000-0000-0000-0000-00000000000b', 30)$$,
  '%not_admin%', 'only admins grant premium');

-- An admin grants it; it shows for Beto only.
select pg_temp.act_as('00000000-0000-0000-0000-00000000000a');
select public.admin_grant_premium('00000000-0000-0000-0000-00000000000b', 30);
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select plan from public.my_plan()) = 'premium', 'granted premium applies');
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
select pg_temp.expect((select count(*) from public.entitlements) = 0,
  'others cannot read my entitlement');

-- Expired: back to free.
reset role;
update public.entitlements set current_period_end = now() - interval '1 day'
  where user_id = '00000000-0000-0000-0000-00000000000b';
select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect((select plan from public.my_plan()) = 'free', 'an expired plan is free');

-- Ads consent.
update public.privacy_settings set ads_consent = 'personalized'
  where user_id = '00000000-0000-0000-0000-00000000000b';
reset role;
select pg_temp.expect(
  (select ads_consent = 'personalized' and ads_consent_at is not null
   from public.privacy_settings where user_id = '00000000-0000-0000-0000-00000000000b'),
  'consent is saved with its time');
insert into public.profile_private (user_id, birth_year)
  values ('00000000-0000-0000-0000-00000000000e', extract(year from now())::int - 15)
  on conflict (user_id) do update set birth_year = excluded.birth_year;
select pg_temp.act_as('00000000-0000-0000-0000-00000000000e');
update public.privacy_settings set ads_consent = 'personalized'
  where user_id = '00000000-0000-0000-0000-00000000000e';
reset role;
select pg_temp.expect(
  (select ads_consent from public.privacy_settings
   where user_id = '00000000-0000-0000-0000-00000000000e') = 'non_personalized',
  'minors never get personalized ads');

select pg_temp.act_as('00000000-0000-0000-0000-00000000000b');
select pg_temp.expect_error(
  $$update public.privacy_settings set ads_consent = 'maybe'
    where user_id = '00000000-0000-0000-0000-00000000000b'$$,
  '%check%', 'only known consent values');
rollback;
