import { computeVisits, dayLabel, durationText, MIN_STOP_MS } from './rules';

const base = Date.parse('2026-12-16T12:00:00Z');
const at = (min: number, lat: number, lng = -69.93) => ({
  lat,
  lng,
  recorded_at: new Date(base + min * 60_000).toISOString(),
});

describe('visits of a day', () => {
  it('finds stops of 5 minutes or more and names the saved places', () => {
    const pts = [
      at(0, 18.48),
      at(10, 18.4801),
      at(30, 18.4802),
      // driving
      at(32, 18.49),
      at(34, 18.5),
      // short stop (red light)
      at(35, 18.51),
      at(36, 18.5101),
      // the mall, 1 h
      at(40, 18.52),
      at(70, 18.5201),
      at(100, 18.5201),
    ];
    const v = computeVisits(pts, [{ name: 'Casa', lat: 18.48, lng: -69.93, radius_m: 150 }]);
    expect(v).toHaveLength(2);
    expect(v[0].place).toBe('Casa');
    expect(v[0].end - v[0].start).toBe(30 * 60_000);
    expect(v[1].place).toBeNull();
    expect(v[1].end - v[1].start).toBe(60 * 60_000);
  });

  it('does not count hours without data (phone off) as a visit', () => {
    const v = computeVisits([
      at(0, 18.48),
      at(10, 18.48),
      at(8 * 60, 18.48),
      at(8 * 60 + 10, 18.48),
    ]);
    expect(v).toHaveLength(2);
    expect(v[0].end - v[0].start).toBe(10 * 60_000);
  });

  it('handles empty, single and unordered points', () => {
    expect(computeVisits([])).toEqual([]);
    expect(computeVisits([at(0, 18.48)])).toEqual([]);
    expect(computeVisits([at(10, 18.48), at(0, 18.48)])).toHaveLength(1);
    expect(computeVisits([{ lat: 1, lng: 1, recorded_at: 'junk' }])).toEqual([]);
  });

  it('joins the same place after a short hop', () => {
    const pts = [at(0, 18.48), at(10, 18.48), at(12, 18.483), at(13, 18.48), at(30, 18.48)];
    const v = computeVisits(pts);
    expect(v).toHaveLength(1);
    expect(v[0].end - v[0].start).toBe(30 * 60_000);
  });

  it('returns nothing for an empty or moving day', () => {
    expect(computeVisits([])).toEqual([]);
    expect(computeVisits([at(0, 18.4), at(1, 18.41), at(2, 18.42)])).toEqual([]);
    expect(MIN_STOP_MS).toBe(300_000);
  });

  it('formats durations and days', () => {
    expect(durationText(45 * 60_000)).toBe('45 min');
    expect(durationText(135 * 60_000)).toBe('2 h 15 min');
    const now = new Date(2026, 11, 16, 9, 0);
    expect(dayLabel(0, now)).toBe('Hoy');
    expect(dayLabel(1, now)).toBe('Ayer');
    expect(dayLabel(2, now)).toBe('lunes 14 dic');
  });
});
