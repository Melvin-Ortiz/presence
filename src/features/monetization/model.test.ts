import { adDecision, can, OFF, shouldAskConsent, type MonetizationState } from './model';
import { noPayments, paymentProvider } from './payments';

const on = (s: Partial<MonetizationState>): MonetizationState => ({ ...OFF, ...s });

describe('monetization switched off (today)', () => {
  it('lets everyone use everything', () => {
    expect(can('history_30_days', OFF)).toBe(true);
    expect(can('places_alerts', OFF)).toBe(true);
  });
  it('never shows ads', () => {
    expect(adDecision(OFF)).toEqual({ show: false, reason: 'off' });
    expect(adDecision(on({ consent: 'personalized' }))).toEqual({ show: false, reason: 'off' });
  });
  it('never asks for ad consent', () => {
    expect(shouldAskConsent(OFF)).toBe(false);
  });
  it('cannot charge anyone', async () => {
    expect(paymentProvider()).toBe(noPayments);
    await expect(noPayments.startCheckout('premium_monthly')).resolves.toMatchObject({
      unavailable: true,
    });
  });
});

describe('premium switched on', () => {
  it('gates extras to premium', () => {
    expect(can('history_30_days', on({ premiumOn: true }))).toBe(false);
    expect(can('history_30_days', on({ premiumOn: true, plan: 'premium' }))).toBe(true);
  });
});

describe('ads switched on', () => {
  it('waits for consent', () => {
    const s = on({ adsOn: true });
    expect(adDecision(s)).toEqual({ show: false, reason: 'no_consent' });
    expect(shouldAskConsent(s)).toBe(true);
  });
  it('respects a no', () => {
    expect(adDecision(on({ adsOn: true, consent: 'none' }))).toEqual({
      show: false,
      reason: 'declined',
    });
  });
  it('honors personalization and never personalizes for minors', () => {
    expect(adDecision(on({ adsOn: true, consent: 'personalized' }))).toEqual({
      show: true,
      personalized: true,
    });
    expect(adDecision(on({ adsOn: true, consent: 'personalized', minor: true }))).toEqual({
      show: true,
      personalized: false,
    });
  });
  it('hides ads for premium only when premium is on', () => {
    expect(
      adDecision(on({ adsOn: true, consent: 'personalized', premiumOn: true, plan: 'premium' })),
    ).toEqual({ show: false, reason: 'premium' });
  });
});
