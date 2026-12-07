import { PERMISSIONS } from '@/permissions/catalog';

import { afterIntro, INTRO_SLIDES, PERMISSION_ICONS, progress, summaryStatus } from './flow';

describe('onboarding flow', () => {
  it('walks the intro slides, then permissions, then the summary', () => {
    expect(afterIntro(0, 3)).toEqual({ kind: 'intro', index: 1 });
    expect(afterIntro(INTRO_SLIDES.length - 1, 3)).toEqual({ kind: 'permission', index: 0 });
    expect(afterIntro(INTRO_SLIDES.length - 1, 0)).toEqual({ kind: 'done' });
  });

  it('progress grows step by step and ends at 1', () => {
    const steps = [
      progress({ kind: 'intro', index: 0 }, 2),
      progress({ kind: 'intro', index: 2 }, 2),
      progress({ kind: 'permission', index: 0 }, 2),
      progress({ kind: 'permission', index: 1 }, 2),
      progress({ kind: 'done' }, 2),
    ];
    for (let i = 1; i < steps.length; i++) expect(steps[i]).toBeGreaterThan(steps[i - 1]);
    expect(steps[0]).toBeGreaterThan(0);
    expect(steps.at(-1)).toBe(1);
  });

  it('has an icon for every permission in the catalog', () => {
    for (const id of Object.keys(PERMISSIONS)) expect(PERMISSION_ICONS).toHaveProperty(id);
  });
});

describe('summaryStatus', () => {
  it('only says Activado when granted', () => {
    expect(summaryStatus('activity', 'granted', 'granted', false)).toEqual({
      label: 'Activado',
      tone: 'ok',
      action: null,
    });
  });
  it('separates pending, denied and blocked', () => {
    expect(summaryStatus('notifications', undefined, 'granted', false).label).toBe('Pendiente');
    expect(summaryStatus('notifications', 'undetermined', 'granted', false).action).toBe('request');
    expect(summaryStatus('notifications', 'denied', 'granted', false)).toMatchObject({
      label: 'No permitido',
      tone: 'warn',
    });
    expect(summaryStatus('location_foreground', 'blocked', 'blocked', true)).toEqual({
      label: 'Requiere ajustes',
      tone: 'danger',
      action: 'settings',
    });
  });
  it('calls approximate location limited and battery a review', () => {
    expect(summaryStatus('location_precise', 'denied', 'granted', false).label).toBe('Limitado');
    expect(summaryStatus('location_precise', 'undetermined', 'denied', false).label).toBe(
      'Pendiente',
    );
    expect(summaryStatus('battery', 'denied', 'granted', false)).toMatchObject({
      label: 'Revisar',
      action: 'request',
    });
  });
});
