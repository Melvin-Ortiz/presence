import {
  effectivePause,
  customPauseError,
  dayLabel,
  formatPauseEnd,
  isPaused,
  pauseEndHint,
  pauseLabel,
  pauseUntil,
  reminderDelaySeconds,
  remainingLabel,
} from './pause';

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
    expect(pauseEndHint('indefinite', now)).toBe('Hasta reanudar');
  });
  it('rolls over to tomorrow late at night', () => {
    expect(pauseEndHint('8h', new Date(2026, 11, 7, 20, 0))).toBe('Mañana, 04:00');
  });
});

describe('pause screen helpers', () => {
  const now = new Date(2026, 11, 7, 14, 30); // Monday
  it('formats the exact end', () => {
    expect(formatPauseEnd(pauseUntil('1h', now), now)).toBe('Hoy, 15:30');
    expect(formatPauseEnd(pauseUntil('tomorrow', now), now)).toBe('Mañana, 08:00');
    expect(formatPauseEnd(new Date(2026, 11, 14, 8, 0).toISOString(), now)).toBe(
      'lun 14 dic, 08:00',
    );
    expect(formatPauseEnd('infinity', now)).toBe('Hasta reanudar');
  });

  it('counts down', () => {
    expect(remainingLabel(null, now)).toBeNull();
    expect(remainingLabel('infinity', now)).toBeNull();
    expect(remainingLabel(pauseUntil('1h', now), now)).toBe('1 h');
    expect(remainingLabel(new Date(2026, 11, 7, 16, 45).toISOString(), now)).toBe('2 h 15 min');
    expect(remainingLabel(new Date(2026, 11, 7, 14, 42).toISOString(), now)).toBe('12 min');
    expect(remainingLabel(new Date(2026, 11, 7, 14, 30, 30).toISOString(), now)).toBe(
      'menos de 1 min',
    );
    expect(remainingLabel(new Date(2026, 11, 9, 17, 30).toISOString(), now)).toBe('2 d 3 h');
  });

  it('validates a custom end', () => {
    expect(customPauseError(new Date(2026, 11, 7, 14, 40), now)).toMatch(/15 minutos/);
    expect(customPauseError(new Date(2026, 11, 7, 22, 0), now)).toBeNull();
    expect(customPauseError(new Date(2027, 1, 1), now)).toMatch(/30 días/);
  });

  it('schedules the reminder 15 minutes ahead', () => {
    expect(reminderDelaySeconds(pauseUntil('1h', now), now)).toBe(45 * 60);
    expect(reminderDelaySeconds('infinity', now)).toBeNull();
    expect(reminderDelaySeconds(new Date(2026, 11, 7, 14, 45).toISOString(), now)).toBeNull();
  });

  it('labels days', () => {
    expect(dayLabel(now, now)).toBe('Hoy');
    expect(dayLabel(new Date(2026, 11, 8), now)).toBe('Mañana');
    expect(dayLabel(new Date(2026, 11, 10), now)).toBe('jue 10 dic');
  });
});

describe('effectivePause', () => {
  const now = new Date('2026-12-16T12:00:00Z');
  it('is null when neither pause is active', () => {
    expect(effectivePause(null, null, now)).toBeNull();
    expect(effectivePause('2026-12-16T11:00:00Z', null, now)).toBeNull();
  });
  it('takes whichever active pause ends later', () => {
    expect(effectivePause(null, '2026-12-16T13:00:00Z', now)).toBe('2026-12-16T13:00:00Z');
    expect(effectivePause('2026-12-16T15:00:00Z', '2026-12-16T13:00:00Z', now)).toBe(
      '2026-12-16T15:00:00Z',
    );
    expect(effectivePause('2026-12-16T13:00:00Z', 'infinity', now)).toBe('infinity');
  });
});
