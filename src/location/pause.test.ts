import { isPaused, pauseLabel, pauseUntil } from './pause';

// Local-time based: build dates with the local constructor so the test works in any time zone.
const now = new Date(2026, 11, 7, 14, 30);

describe('pause', () => {
  it('computes the end of each option', () => {
    expect(new Date(pauseUntil('1h', now)).getTime() - now.getTime()).toBe(3_600_000);
    expect(new Date(pauseUntil('8h', now)).getTime() - now.getTime()).toBe(8 * 3_600_000);
    expect(new Date(pauseUntil('tomorrow', now)).getTime()).toBe(
      new Date(2026, 11, 8, 8, 0).getTime(),
    );
    expect(pauseUntil('indefinite', now)).toBe('infinity');
  });

  it('knows when a pause is active', () => {
    expect(isPaused(null, now)).toBe(false);
    expect(isPaused('infinity', now)).toBe(true);
    expect(isPaused(pauseUntil('1h', now), now)).toBe(true);
    expect(isPaused(new Date(2026, 11, 7, 14, 0).toISOString(), now)).toBe(false);
    expect(isPaused('garbage', now)).toBe(false);
  });

  it('labels the pause for the circle', () => {
    expect(pauseLabel(null, now)).toBeNull();
    expect(pauseLabel('infinity', now)).toBe('En pausa indefinida');
    expect(pauseLabel(pauseUntil('1h', now), now)).toBe('En pausa hasta las 15:30');
    expect(pauseLabel(pauseUntil('tomorrow', now), now)).toBe('En pausa hasta mañana a las 08:00');
  });
});
