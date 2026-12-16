import {
  inVehicle,
  drivingOnAfterCrash,
  looksLikeCrash,
  stillStep,
  stillText,
  STILL_ALERT_MS,
  type Fix,
} from './rules';

const P = { lat: 18.4861, lng: -69.9312 };
const fix = (over: Partial<Fix> = {}): Fix => ({ ...P, speed: 0, accuracy: 10, at: 0, ...over });

describe('still outside my places', () => {
  it('alerts once after two hours in the same spot', () => {
    let r = stillStep(null, fix(), false);
    expect(r.alert).toBe(false);
    r = stillStep(r.state, fix({ at: STILL_ALERT_MS - 1, lat: P.lat + 0.0005 }), false);
    expect(r.alert).toBe(false);
    r = stillStep(r.state, fix({ at: STILL_ALERT_MS }), false);
    expect(r.alert).toBe(true);
    r = stillStep(r.state, fix({ at: STILL_ALERT_MS * 2 }), false);
    expect(r.alert).toBe(false);
  });

  it('never alerts inside a saved place, and starts over after moving', () => {
    let r = stillStep(null, fix(), true);
    r = stillStep(r.state, fix({ at: STILL_ALERT_MS * 3 }), true);
    expect(r.alert).toBe(false);
    r = stillStep(r.state, fix({ at: STILL_ALERT_MS * 3, lat: P.lat + 0.01 }), false);
    expect(r.state?.since).toBe(STILL_ALERT_MS * 3);
  });

  it('ignores imprecise fixes', () => {
    const r = stillStep(null, fix({ accuracy: 500 }), false);
    expect(r.state).toBeNull();
  });

  it('says how long', () => {
    expect(stillText(0, 3 * 3_600_000 + 60_000)).toBe('⏸️ Llevo 3 h sin moverme de aquí.');
  });
});

describe('possible crash', () => {
  const at = (s: number, speed: number, accuracy = 8) => fix({ at: s * 1000, speed, accuracy });
  it('detects a stop from 60 km/h in about a second', () => {
    expect(looksLikeCrash([at(0, 16), at(1, 16.5), at(2, 17), at(3, 0.5)])).toBe(true);
  });
  it('a hard brake over several seconds is not a crash', () => {
    expect(looksLikeCrash([at(0, 16), at(1, 16), at(2, 14), at(3, 8), at(4, 1)])).toBe(false);
  });
  it('needs cruising speed on several fixes and good accuracy', () => {
    expect(looksLikeCrash([at(0, 5), at(1, 16), at(2, 17), at(3, 0)])).toBe(false);
    expect(looksLikeCrash([at(0, 16), at(1, 16), at(2, 17), at(3, 0, 80)])).toBe(false);
    expect(looksLikeCrash([at(1, 16), at(2, 17), at(3, 0)])).toBe(false);
  });
  it('a gap in the fixes (tunnel) is not a crash', () => {
    expect(looksLikeCrash([at(0, 16), at(1, 16), at(2, 17), at(9, 0)])).toBe(false);
  });
  it('stays quiet on a walk, a bus stop and missing speed', () => {
    expect(looksLikeCrash([at(0, 1.4), at(1, 1.5), at(2, 1.3), at(3, 0)])).toBe(false);
    expect(looksLikeCrash([at(0, 8), at(1, 9), at(2, 8), at(3, 0)])).toBe(false);
    expect(looksLikeCrash([])).toBe(false);
    expect(looksLikeCrash([at(0, 16), at(1, 16), at(2, 17), fix({ at: 3000, speed: null })])).toBe(
      false,
    );
  });
  it('is withdrawn when the phone keeps driving after the question', () => {
    expect(drivingOnAfterCrash(10_000, [at(20, 14)])).toBe(true);
    expect(drivingOnAfterCrash(10_000, [at(11, 14)])).toBe(false); // the same moment
    expect(drivingOnAfterCrash(10_000, [at(20, 0.5), at(30, 1)])).toBe(false);
    expect(drivingOnAfterCrash(10_000, [at(20, 14, 80)])).toBe(false);
  });
});

describe('in a vehicle', () => {
  const now = Date.parse('2026-12-16T12:00:00Z');
  it('needs speed and a recent fix', () => {
    expect(inVehicle({ speed_mps: 12, recorded_at: '2026-12-16T11:59:30Z' }, now)).toBe(true);
    expect(inVehicle({ speed_mps: 1.4, recorded_at: '2026-12-16T11:59:30Z' }, now)).toBe(false);
    expect(inVehicle({ speed_mps: 12, recorded_at: '2026-12-16T11:50:00Z' }, now)).toBe(false);
    expect(inVehicle(null, now)).toBe(false);
  });
});
