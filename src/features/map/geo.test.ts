import {
  formatKm,
  startOfToday,
  trailMeters,
  distanceMeters,
  glideDuration,
  formatDistance,
  lerpPosition,
  movementIcon,
  shouldGlide,
  trayOrder,
} from './geo';
import type { MapMember } from './model';

const bogota = { lat: 4.711, lng: -74.0721 };
const medellin = { lat: 6.2442, lng: -75.5812 };

describe('distanceMeters', () => {
  it('is 0 for the same point and ~240 km Bogotá-Medellín', () => {
    expect(distanceMeters(bogota, bogota)).toBe(0);
    expect(distanceMeters(bogota, medellin) / 1000).toBeCloseTo(240, -1);
  });

  it('measures short hops in meters', () => {
    const d = distanceMeters(bogota, { lat: bogota.lat + 0.001, lng: bogota.lng });
    expect(d).toBeGreaterThan(105);
    expect(d).toBeLessThan(118);
  });
});

describe('formatDistance', () => {
  it.each([
    [10, 'aquí cerca'],
    [853, 'a 850 m'],
    [1234, 'a 1,2 km'],
    [37_400, 'a 37 km'],
    [-1, ''],
    [NaN, ''],
  ])('%p -> %p', (m, text) => expect(formatDistance(m)).toBe(text));
});

describe('glide helpers', () => {
  it('interpolates and clamps', () => {
    expect(lerpPosition({ lat: 0, lng: 0 }, { lat: 10, lng: 20 }, 0.5)).toEqual({
      lat: 5,
      lng: 10,
    });
    expect(lerpPosition({ lat: 0, lng: 0 }, { lat: 10, lng: 20 }, 2)).toEqual({ lat: 10, lng: 20 });
  });

  it('glides for about the gap between fixes, so moving markers never stop', () => {
    expect(glideDuration(1_000)).toBe(1_050);
    expect(glideDuration(100)).toBe(300);
    expect(glideDuration(4_000)).toBe(3_000);
    expect(glideDuration(30_000)).toBe(600);
    expect(glideDuration(null)).toBe(600);
  });

  it('only glides for real, moderate moves', () => {
    expect(shouldGlide(bogota, bogota)).toBe(false);
    expect(shouldGlide(bogota, { lat: bogota.lat + 0.001, lng: bogota.lng })).toBe(true);
    expect(shouldGlide(bogota, medellin)).toBe(false);
  });
});

describe('trayOrder', () => {
  const member = (id: string, name: string, at?: { lat: number; lng: number }): MapMember => ({
    user_id: id,
    display_name: name,
    avatar_url: null,
    avatar_emoji: null,
    status_text: null,
    color: '#4F46E5',
    sharing_paused_until: null,
    permission_status: null,
    location: at
      ? {
          user_id: id,
          lat: at.lat,
          lng: at.lng,
          accuracy_m: 5,
          speed_mps: null,
          battery_level: null,
          is_charging: null,
          recorded_at: '2026-12-07T10:00:00Z',
        }
      : null,
  });

  it('puts me first, then nearest, then people without location by name', () => {
    const list = [
      member('far', 'Zoe', medellin),
      member('none2', 'Bea'),
      member('me', 'Yo', bogota),
      member('near', 'Ana', { lat: 4.72, lng: -74.07 }),
      member('none1', 'Ana'),
    ];
    expect(trayOrder(list, 'me').map((m) => m.user_id)).toEqual([
      'me',
      'near',
      'far',
      'none1',
      'none2',
    ]);
  });
});

describe('movementIcon', () => {
  it('shows nothing standing or walking, a bike or a car when faster', () => {
    expect(movementIcon(null)).toBeNull();
    expect(movementIcon(1.2)).toBeNull();
    expect(movementIcon(4)).toBe('bicycle');
    expect(movementIcon(15)).toBe('car');
  });
});

describe('trail helpers', () => {
  it('starts today at local midnight', () => {
    const d = startOfToday(new Date(2026, 11, 16, 15, 30));
    expect([d.getHours(), d.getMinutes(), d.getDate()]).toEqual([0, 0, 16]);
  });
  it('adds up the length of a trail', () => {
    // ~111 m per 0.001 degree of latitude.
    expect(
      trailMeters([
        [-74, 4.6],
        [-74, 4.601],
        [-74, 4.602],
      ]),
    ).toBeCloseTo(222, -1);
    expect(trailMeters([])).toBe(0);
  });
});

describe('formatKm', () => {
  it('writes meters and kilometers in Spanish', () => {
    expect(formatKm(846)).toBe('850 m');
    expect(formatKm(3240)).toBe('3,2 km');
    expect(formatKm(37_400)).toBe('37 km');
  });
});
