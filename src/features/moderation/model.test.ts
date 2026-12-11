import {
  actionDuration,
  appealError,
  REPORT_REASONS,
  reportError,
  reportStatusLabel,
  restrictionState,
  restrictionText,
} from './model';

const now = new Date('2026-12-10T12:00:00Z');

describe('reportError', () => {
  it('needs a reason', () => {
    expect(reportError(null, '')).toBe('Elige un motivo.');
  });
  it('asks for words only for "other"', () => {
    expect(reportError('spam', '')).toBeNull();
    expect(reportError('other', 'eh')).toBe('Cuéntanos qué pasa.');
    expect(reportError('other', 'Me pide dinero')).toBeNull();
  });
  it('caps the comment', () => {
    expect(reportError('spam', 'x'.repeat(501))).toMatch(/500/);
  });
});

describe('appealError', () => {
  it('asks for a real explanation', () => {
    expect(appealError('no')).toBe('Explica un poco más.');
    expect(appealError('Fue un malentendido.')).toBeNull();
    expect(appealError('x'.repeat(1001))).toMatch(/1000/);
  });
});

describe('restrictions', () => {
  it('is none without rows or with expired dates', () => {
    expect(restrictionState(null, now).level).toBe('none');
    expect(
      restrictionState({ muted_until: '2026-12-01T00:00:00Z', suspended_until: null }, now).level,
    ).toBe('none');
  });
  it('prefers suspension over mute', () => {
    const s = restrictionState(
      { muted_until: '2026-12-20T00:00:00Z', suspended_until: 'infinity' },
      now,
    );
    expect(s.level).toBe('suspended');
    expect(restrictionText(s)).toBe('Cuenta suspendida sin fecha de fin.');
  });
  it('explains a mute', () => {
    const s = restrictionState({ muted_until: '2026-12-20T00:00:00Z', suspended_until: null }, now);
    expect(s.level).toBe('muted');
    expect(restrictionText(s)).toMatch(/^No puedes escribir por privado hasta el/);
  });
});

describe('labels', () => {
  it('covers every reason the database accepts', () => {
    expect(REPORT_REASONS.map((r) => r.value).sort()).toEqual(
      ['harassment', 'hate', 'impersonation', 'minors', 'other', 'sexual', 'spam'].sort(),
    );
  });
  it('keeps reason labels and hints short enough for one line', () => {
    for (const r of REPORT_REASONS) {
      expect(r.label.length).toBeLessThanOrEqual(20);
      expect(r.hint.length).toBeLessThanOrEqual(34);
    }
  });
  it('describes report outcomes', () => {
    expect(reportStatusLabel('new', null)).toBe('Recibido');
    expect(reportStatusLabel('resolved', 'action_taken')).toBe('Tomamos medidas');
    expect(reportStatusLabel('resolved', 'no_violation')).toBe('Sin infracción');
  });
  it('describes durations', () => {
    expect(actionDuration('ban', 'infinity', now)).toBe('Sin fecha de fin');
    expect(actionDuration('warn', null, now)).toBeNull();
    expect(actionDuration('mute', '2026-12-01T00:00:00Z', now)).toBe('Ya terminó');
  });
});
