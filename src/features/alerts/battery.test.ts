import { batteryAlert, batteryText } from './battery-rules';

describe('batteryAlert', () => {
  it('alerts once when the battery drops to 10 % without charging', () => {
    expect(batteryAlert({ level: 0.09, charging: false }, false)).toEqual({
      send: true,
      alerted: true,
    });
    expect(batteryAlert({ level: 0.05, charging: false }, true)).toEqual({
      send: false,
      alerted: true,
    });
  });

  it('resets after charging or above 20 %, not in between', () => {
    expect(batteryAlert({ level: 0.08, charging: true }, true).alerted).toBe(false);
    expect(batteryAlert({ level: 0.25, charging: false }, true).alerted).toBe(false);
    expect(batteryAlert({ level: 0.15, charging: false }, true)).toEqual({
      send: false,
      alerted: true,
    });
  });

  it('does nothing without a reading', () => {
    expect(batteryAlert({ level: null, charging: null }, false).send).toBe(false);
  });

  it('writes the level as a whole percent', () => {
    expect(batteryText(0.087)).toBe('🔋 Me queda 9 % de batería.');
  });
});
