import { etaText, isArrived, roughEtaSeconds, tripArrivedText, tripStartText } from './rules';

const HOME = { lat: 18.4861, lng: -69.9312 };
const now = new Date(2026, 11, 16, 9, 0);

describe('trips', () => {
  it('counts as arrived within 100 m, or within a worse accuracy up to 150 m', () => {
    expect(isArrived({ lat: 18.4866, lng: -69.9312 }, HOME)).toBe(true); // ~55 m
    expect(isArrived({ lat: 18.4874, lng: -69.9312 }, HOME)).toBe(false); // ~145 m
    expect(isArrived({ lat: 18.4874, lng: -69.9312, accuracy_m: 150 }, HOME)).toBe(true);
    expect(isArrived({ lat: 18.489, lng: -69.9312, accuracy_m: 900 }, HOME)).toBe(false);
  });

  it('estimates a time without a route from distance and speed', () => {
    const far = { lat: 18.5761, lng: -69.9312 }; // ~10 km
    // 13 km of streets at 25 km/h ≈ 31 min
    expect(Math.round(roughEtaSeconds(far, HOME, null) / 60)).toBe(31);
    // At 60 km/h ≈ 13 min
    expect(Math.round(roughEtaSeconds(far, HOME, 60 / 3.6) / 60)).toBe(13);
    // Short distance: walking
    const near = { lat: 18.4951, lng: -69.9312 }; // ~1 km → 1.3 km at 5 km/h ≈ 16 min
    expect(Math.round(roughEtaSeconds(near, HOME, null) / 60)).toBe(16);
  });

  it('writes the arrival time', () => {
    expect(etaText(new Date(2026, 11, 16, 9, 12).toISOString(), now)).toBe(
      'llega en 12 min (9:12 a. m.)',
    );
    expect(etaText(new Date(2026, 11, 16, 10, 5).toISOString(), now)).toBe(
      'llega en 1 h 5 min (10:05 a. m.)',
    );
    expect(etaText(new Date(2026, 11, 16, 8, 59).toISOString(), now)).toBe('llegando');
    expect(etaText(null, now)).toBeNull();
  });

  it('writes the chat lines', () => {
    expect(tripStartText('Casa', new Date(2026, 11, 16, 9, 20).toISOString(), now)).toBe(
      '🚗 Voy en camino a Casa. Llego en 20 min (9:20 a. m.).',
    );
    expect(tripStartText('Casa', null, now)).toBe('🚗 Voy en camino a Casa.');
    expect(tripArrivedText('Casa')).toBe('🏁 Llegué a Casa.');
  });
});
