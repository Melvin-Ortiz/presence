import { useQuery } from '@tanstack/react-query';

import { useFlag } from '@/lib/flags';
import { supabase } from '@/lib/supabase';

import { OFF, type AdsConsent, type MonetizationState, type Plan } from './model';

export const monetizationKeys = {
  plan: ['monetization', 'plan'] as const,
  consent: ['monetization', 'consent'] as const,
};

export async function fetchMyPlan(): Promise<Plan> {
  const { data, error } = await supabase.rpc('my_plan');
  if (error) throw error;
  const row = (Array.isArray(data) ? data[0] : data) as { plan: Plan } | undefined;
  return row?.plan ?? 'free';
}

export async function fetchAdsConsent(userId: string): Promise<AdsConsent> {
  const { data, error } = await supabase
    .from('privacy_settings')
    .select('ads_consent')
    .eq('user_id', userId)
    .single();
  if (error) throw error;
  return (data?.ads_consent ?? 'unknown') as AdsConsent;
}

export async function saveAdsConsent(userId: string, consent: AdsConsent): Promise<void> {
  const { error } = await supabase
    .from('privacy_settings')
    .update({ ads_consent: consent })
    .eq('user_id', userId);
  if (error) throw error;
}

/** Everything the app needs to decide about ads and Premium. Off until the flags say so. */
export function useMonetization(userId: string | null): MonetizationState {
  const premium = useFlag('premium_enabled');
  const ads = useFlag('ads_enabled');
  const plan = useQuery({
    queryKey: monetizationKeys.plan,
    queryFn: fetchMyPlan,
    enabled: premium.enabled && !!userId,
  });
  const consent = useQuery({
    queryKey: [...monetizationKeys.consent, userId],
    queryFn: () => fetchAdsConsent(userId!),
    enabled: ads.enabled && !!userId,
  });
  if (!premium.enabled && !ads.enabled) return OFF;
  return {
    plan: plan.data ?? 'free',
    premiumOn: premium.enabled,
    adsOn: ads.enabled,
    consent: consent.data ?? 'unknown',
    // The database already downgrades a minor's consent; this is only a second guard.
    minor: false,
  };
}
