import { MIN_NOTICE_GAP_MS, placeText, placeTransition, placesKey } from './rules';

describe('placeTransition', () => {
  it('only records the side on the first event of a place', () => {
    expect(placeTransition(undefined, 'enter', 1000)).toEqual({
      notify: false,
      side: 'in',
      noticeAt: null,
    });
  });

  it('announces a change of side', () => {
    expect(placeTransition({ side: 'out', noticeAt: null }, 'enter', 1000)).toEqual({
      notify: true,
      side: 'in',
      noticeAt: 1000,
    });
  });

  it('ignores repeats and bouncing at the edge', () => {
    expect(placeTransition({ side: 'in', noticeAt: 1 }, 'enter', 5000).notify).toBe(false);
    const soon = placeTransition({ side: 'in', noticeAt: 1000 }, 'exit', 1000 + 60_000);
    expect(soon).toEqual({ notify: false, side: 'out', noticeAt: 1000 });
    const later = placeTransition(
      { side: 'in', noticeAt: 1000 },
      'exit',
      1000 + MIN_NOTICE_GAP_MS + 1,
    );
    expect(later.notify).toBe(true);
  });
});

describe('placeText and placesKey', () => {
  it('writes the notice', () => {
    expect(placeText('Casa', 'in')).toBe('🏠 Llegué a Casa.');
    expect(placeText('Casa', 'out')).toBe('🚶 Salí de Casa.');
  });

  it('changes only when an area changes', () => {
    const a = { id: 'a', circle_id: 'c', name: 'Casa', lat: 1, lng: 2, radius_m: 100 };
    const b = { ...a, id: 'b' };
    expect(placesKey([a, b])).toBe(placesKey([b, { ...a, name: 'Hogar' }]));
    expect(placesKey([a])).not.toBe(placesKey([{ ...a, radius_m: 200 }]));
  });
});
