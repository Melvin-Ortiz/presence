import {
  bannerText,
  fixAction,
  fromResponse,
  lightFor,
  missingRequired,
  pendingSteps,
  preciseState,
  profileStatusChanged,
  toProfileStatus,
  type Snapshot,
} from './status';

const allGranted: Snapshot = {
  location_foreground: 'granted',
  location_background: 'granted',
  location_precise: 'granted',
  notifications: 'granted',
  battery: 'granted',
  background_refresh: 'granted',
  activity: 'granted',
};

describe('fromResponse', () => {
  it('maps expo permission responses', () => {
    expect(fromResponse({ granted: true, status: 'granted', canAskAgain: true })).toBe('granted');
    expect(fromResponse({ granted: false, status: 'undetermined', canAskAgain: true })).toBe(
      'undetermined',
    );
    expect(fromResponse({ granted: false, status: 'denied', canAskAgain: true })).toBe('denied');
    expect(fromResponse({ granted: false, status: 'denied', canAskAgain: false })).toBe('blocked');
  });
});

describe('preciseState', () => {
  it('needs the foreground grant first', () => {
    expect(preciseState('android', 'undetermined', undefined)).toBe('undetermined');
    expect(preciseState('ios', 'denied', undefined)).toBe('undetermined');
    expect(preciseState('ios', 'blocked', undefined)).toBe('blocked');
  });
  it('reads accuracy per platform', () => {
    expect(preciseState('android', 'granted', 'fine')).toBe('granted');
    expect(preciseState('android', 'granted', 'coarse')).toBe('denied');
    expect(preciseState('ios', 'granted', 'full')).toBe('granted');
    // iOS: "Ubicación exacta" can only be turned on in Settings.
    expect(preciseState('ios', 'granted', 'reduced')).toBe('blocked');
  });
});

describe('traffic light', () => {
  it('is red only for missing required permissions', () => {
    expect(lightFor('location_background', 'denied')).toBe('red');
    expect(lightFor('location_foreground', undefined)).toBe('red');
    expect(lightFor('notifications', 'blocked')).toBe('yellow');
    expect(lightFor('activity', 'undetermined')).toBe('yellow');
    expect(lightFor('location_foreground', 'granted')).toBe('green');
  });
});

describe('banner and onboarding', () => {
  it('shows nothing when required permissions are granted', () => {
    expect(bannerText('android', { ...allGranted, notifications: 'denied' })).toBeNull();
    expect(missingRequired('ios', allGranted)).toEqual([]);
  });

  it('names the first missing required permission', () => {
    const s: Snapshot = { ...allGranted, location_background: 'denied' };
    expect(missingRequired('android', s)).toEqual(['location_background']);
    expect(bannerText('android', s)).toBe(
      'Tu ubicación no se está compartiendo: falta la ubicación todo el tiempo.',
    );
  });

  it('a fresh install walks every step for its platform, in order', () => {
    expect(pendingSteps('android', {})).toEqual([
      'location_foreground',
      'location_background',
      'location_precise',
      'notifications',
      'battery',
      'activity',
    ]);
    expect(pendingSteps('ios', {})).toEqual([
      'location_foreground',
      'location_background',
      'location_precise',
      'notifications',
      'background_refresh',
      'activity',
    ]);
  });

  it('skips granted steps', () => {
    expect(pendingSteps('ios', { ...allGranted, activity: 'denied' })).toEqual(['activity']);
  });

  it('fixes blocked permissions in Settings', () => {
    expect(fixAction('blocked')).toBe('settings');
    expect(fixAction('denied')).toBe('request');
    expect(fixAction(undefined)).toBe('request');
    expect(fixAction('granted')).toBe('none');
  });
});

describe('profile permission_status', () => {
  const now = new Date('2026-12-07T10:00:00Z');

  it('stores every permission of the platform', () => {
    expect(toProfileStatus('ios', { location_foreground: 'granted' }, now)).toEqual({
      platform: 'ios',
      checked_at: '2026-12-07T10:00:00.000Z',
      location_foreground: 'granted',
      location_background: 'undetermined',
      location_precise: 'undetermined',
      notifications: 'undetermined',
      background_refresh: 'undetermined',
      activity: 'undetermined',
    });
  });

  it('detects changes but ignores the timestamp', () => {
    const a = toProfileStatus('android', allGranted, now);
    const b = toProfileStatus('android', allGranted, new Date('2026-12-08T00:00:00Z'));
    expect(profileStatusChanged(a, b)).toBe(false);
    expect(profileStatusChanged({}, b)).toBe(true);
    expect(profileStatusChanged(null, b)).toBe(true);
    const c = toProfileStatus('android', { ...allGranted, battery: 'denied' }, now);
    expect(profileStatusChanged(a, c)).toBe(true);
  });
});
