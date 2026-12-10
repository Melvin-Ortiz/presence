import { formatVoiceDuration } from './voice';

describe('formatVoiceDuration', () => {
  it('shows minutes and two-digit seconds, rounded down', () => {
    expect(formatVoiceDuration(0)).toBe('0:00');
    expect(formatVoiceDuration(7999)).toBe('0:07');
    expect(formatVoiceDuration(83_000)).toBe('1:23');
    expect(formatVoiceDuration(600_000)).toBe('10:00');
    expect(formatVoiceDuration(-5)).toBe('0:00');
  });
});
