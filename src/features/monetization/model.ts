// Monetization rules, ready but off (docs/MONETIZACION.md). Pure functions: no SDK, no network.
//
// Two switches in public.feature_flags decide everything:
// * premium_enabled: while off, everyone can do everything (`can` is always true).
// * ads_enabled: while off, no ad is ever requested or shown.
// Anything people use today stays free when Premium turns on: Premium only adds.

export type Plan = 'free' | 'premium';
export type AdsConsent = 'unknown' | 'personalized' | 'non_personalized' | 'none';

/** Extras that Premium would add. None of them exists in the app yet. */
export const PREMIUM_FEATURES = {
  history_30_days: 'Historial de 30 días',
  places_alerts: 'Avisos al llegar y salir de lugares',
  custom_markers: 'Marcadores personalizados',
  no_ads: 'Sin anuncios',
} as const;
export type PremiumFeature = keyof typeof PREMIUM_FEATURES;

export type MonetizationState = {
  plan: Plan;
  premiumOn: boolean;
  adsOn: boolean;
  consent: AdsConsent;
  minor: boolean;
};

export const OFF: MonetizationState = {
  plan: 'free',
  premiumOn: false,
  adsOn: false,
  consent: 'unknown',
  minor: false,
};

/** May this person use a Premium extra? Always yes while Premium is switched off. */
export function can(feature: PremiumFeature, s: MonetizationState): boolean {
  if (!s.premiumOn) return true;
  return s.plan === 'premium';
}

export type AdDecision =
  | { show: false; reason: 'off' | 'premium' | 'no_consent' | 'declined' }
  | { show: true; personalized: boolean };

/**
 * Whether an ad slot may show an ad. Never without an explicit answer from the person; minors
 * only ever get non-personalized ads (the database enforces it too).
 */
export function adDecision(s: MonetizationState): AdDecision {
  if (!s.adsOn) return { show: false, reason: 'off' };
  if (s.premiumOn && s.plan === 'premium') return { show: false, reason: 'premium' };
  if (s.consent === 'unknown') return { show: false, reason: 'no_consent' };
  if (s.consent === 'none') return { show: false, reason: 'declined' };
  return { show: true, personalized: s.consent === 'personalized' && !s.minor };
}

/** Ask for consent only when ads are on, the person has not answered and is not Premium. */
export function shouldAskConsent(s: MonetizationState): boolean {
  const d = adDecision(s);
  return !d.show && d.reason === 'no_consent';
}

export const CONSENT_OPTIONS: { value: Exclude<AdsConsent, 'unknown'>; label: string }[] = [
  { value: 'non_personalized', label: 'Anuncios generales' },
  { value: 'personalized', label: 'Según mis intereses' },
  { value: 'none', label: 'Ninguno' },
];
