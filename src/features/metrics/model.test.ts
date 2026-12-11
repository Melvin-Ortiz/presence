import { duration, funnelRates, percent, stickiness } from './model';

describe('metrics model', () => {
  it('computes funnel rates against the first step', () => {
    expect(
      funnelRates([
        { step: 'signup', users: 8 },
        { step: 'circle', users: 3 },
      ]).map((f) => f.rate),
    ).toEqual([100, 37.5]);
    expect(funnelRates([{ step: 'signup', users: 0 }])[0]?.rate).toBe(0);
  });

  it('formats stickiness, percents and durations', () => {
    expect(stickiness(25, 100)).toBe(25);
    expect(stickiness(1, 0)).toBeNull();
    expect(percent(null)).toBe('—');
    expect(duration(850)).toBe('850 ms');
    expect(duration(null)).toBe('—');
  });
});
