import {
  accuracyText,
  batteryText,
  boundsFor,
  directionsFallbackUrl,
  directionsUrl,
  formatAddress,
  keepNewer,
  limitedReason,
  mergeLocation,
  speedText,
  type LiveLocation,
  type MapMember,
} from './model';

const loc = (user_id: string, lat: number, lng: number, recorded_at = '2026-12-07T10:00:00Z') =>
  ({
    user_id,
    lat,
    lng,
    accuracy_m: 10,
    speed_mps: null,
    battery_level: null,
    is_charging: null,
    recorded_at,
  }) satisfies LiveLocation;

const member = (user_id: string, location: LiveLocation | null): MapMember => ({
  user_id,
  display_name: user_id,
  avatar_url: null,
  avatar_emoji: null,
  status_text: null,
  color: '#4F46E5',
  sharing_paused_until: null,
  permission_status: null,
  location,
});

describe('boundsFor', () => {
  it('wraps every located member', () => {
    expect(boundsFor([member('a', loc('a', 4, -74)), member('b', loc('b', 5, -73))])).toEqual([
      -74, 4, -73, 5,
    ]);
  });
  it('pads a single point and ignores members without location', () => {
    const b = boundsFor([member('a', loc('a', 4, -74)), member('b', null)]);
    expect(b?.[2]! - b?.[0]!).toBeCloseTo(0.01);
    expect(boundsFor([member('b', null)])).toBeNull();
  });
});

describe('directions', () => {
  it('uses the platform maps app without API keys', () => {
    expect(directionsUrl('ios', 4.6, -74.08)).toBe('maps://?daddr=4.600000,-74.080000');
    expect(directionsUrl('android', 4.6, -74.08)).toBe('google.navigation:q=4.600000,-74.080000');
    expect(directionsFallbackUrl(4.6, -74.08, 'Ana María')).toBe(
      'geo:4.600000,-74.080000?q=4.600000,-74.080000(Ana%20Mar%C3%ADa)',
    );
  });
});

describe('status texts', () => {
  it('explains limited location', () => {
    expect(limitedReason(null)).toBeNull();
    expect(limitedReason({})).toBeNull();
    expect(limitedReason({ location_foreground: 'denied' })).toBe(
      'Ubicación desactivada en su teléfono',
    );
    expect(limitedReason({ location_foreground: 'granted', location_background: 'denied' })).toBe(
      'Ubicación limitada: solo con la app abierta',
    );
    expect(
      limitedReason({
        location_foreground: 'granted',
        location_background: 'granted',
        location_precise: 'denied',
      }),
    ).toBe('Ubicación aproximada');
    expect(
      limitedReason({
        location_foreground: 'granted',
        location_background: 'granted',
        location_precise: 'granted',
      }),
    ).toBeNull();
  });
  it('formats battery, speed and accuracy', () => {
    expect(batteryText(0.456, false)).toBe('Batería 46 %');
    expect(batteryText(1, true)).toBe('Batería 100 % (cargando)');
    expect(batteryText(null, null)).toBeNull();
    expect(speedText(0.5)).toBeNull();
    expect(speedText(13.9)).toBe('50 km/h');
    expect(accuracyText(12.4)).toBe('±12 m');
    expect(accuracyText(2500)).toBe('±2.5 km');
  });
});

describe('mergeLocation', () => {
  it('replaces with newer and ignores older updates', () => {
    const base = [loc('a', 1, 1, '2026-12-07T10:00:00Z')];
    expect(mergeLocation(base, loc('a', 2, 2, '2026-12-07T10:01:00Z'))[0].lat).toBe(2);
    expect(mergeLocation(base, loc('a', 3, 3, '2026-12-07T09:00:00Z'))).toBe(base);
    expect(mergeLocation(base, loc('b', 5, 5))).toHaveLength(2);
  });
});

describe('keepNewer', () => {
  it('keeps a newer row the map already shows and drops people no longer returned', () => {
    const shown = [loc('me', 9, 9, '2026-12-07T10:00:05Z'), loc('gone', 1, 1)];
    const fresh = [loc('me', 1, 1, '2026-12-07T10:00:00Z'), loc('b', 2, 2)];
    const out = keepNewer(fresh, shown);
    expect(out.map((l) => [l.user_id, l.lat])).toEqual([
      ['me', 9],
      ['b', 2],
    ]);
    expect(keepNewer(fresh, undefined)).toEqual(fresh);
  });
});

describe('formatAddress', () => {
  it('builds a short approximate address', () => {
    expect(formatAddress({ street: 'Calle 26', streetNumber: '13-19', city: 'Bogotá' })).toBe(
      'Cerca de Calle 26 13-19, Bogotá',
    );
    expect(formatAddress({ name: 'Parque', city: 'Parque' })).toBe('Cerca de Parque');
    expect(formatAddress({ district: 'Chapinero', subregion: 'Bogotá' })).toBe(
      'Cerca de Chapinero, Bogotá',
    );
    expect(formatAddress({})).toBeNull();
    expect(formatAddress(null)).toBeNull();
  });
});
