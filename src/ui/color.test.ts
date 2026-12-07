import { mix, ringStops, withAlpha } from './color';

describe('color helpers', () => {
  it('mixes toward a target', () => {
    expect(mix('#000000', '#FFFFFF', 0.5)).toBe('#808080');
    expect(mix('#4F46E5', '#FFFFFF', 0)).toBe('#4F46E5');
    expect(mix('#4F46E5', '#000000', 1)).toBe('#000000');
  });
  it('clamps the amount and keeps bad input', () => {
    expect(mix('#102030', '#FFFFFF', -1)).toBe('#102030');
    expect(mix('red', '#FFFFFF', 0.5)).toBe('red');
  });
  it('adds alpha', () => {
    expect(withAlpha('#4F46E5', 0.25)).toBe('#4F46E540');
    expect(withAlpha('#4f46e5', 1)).toBe('#4F46E5FF');
  });
  it('builds ring stops around the color', () => {
    const [light, mid, dark] = ringStops('#4F46E5');
    expect(mid).toBe('#4F46E5');
    expect(light).not.toBe(mid);
    expect(dark).not.toBe(mid);
  });
});
