import { isPaused, pauseEndHint, pauseLabel, pauseUntil } from './pause';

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

describe('pauseEndHint', () => {
  const now = new Date(2026, 11, 7, 14, 30);
  it('says the end time of each option', () => {
    expect(pauseEndHint('1h', now)).toBe('Hasta las 15:30');
    expect(pauseEndHint('8h', now)).toBe('Hasta las 22:30');
    expect(pauseEndHint('tomorrow', now)).toBe('Mañana, 08:00');
    expect(pauseEndHint('indefinite', now)).toBe('Hasta que la reanudes');
  });
  it('rolls over to tomorrow late at night', () => {
    expect(pauseEndHint('8h', new Date(2026, 11, 7, 20, 0))).toBe('Mañana, 04:00');
  });
});
