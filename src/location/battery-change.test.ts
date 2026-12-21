import { batteryChanged, readSentBattery } from './battery-change';

describe('batteryChanged', () => {
  it('sends the first reading', () => {
    expect(batteryChanged(null, { level: 0.5, charging: false })).toBe(true);
  });
  it('ignores an unreadable battery', () => {
    expect(batteryChanged(null, { level: null, charging: null })).toBe(false);
  });
  it('sends when the phone is plugged in or unplugged', () => {
    expect(batteryChanged({ level: 0.76, charging: false }, { level: 0.76, charging: true })).toBe(
      true,
    );
  });
  it('sends when the level moved 5 points or more', () => {
    expect(batteryChanged({ level: 0.76, charging: true }, { level: 0.81, charging: true })).toBe(
      true,
    );
    expect(batteryChanged({ level: 0.76, charging: true }, { level: 1, charging: true })).toBe(
      true,
    );
  });
  it('waits for small changes', () => {
    expect(batteryChanged({ level: 0.76, charging: false }, { level: 0.74, charging: false })).toBe(
      false,
    );
  });
});

describe('readSentBattery', () => {
  it('reads what was saved and survives garbage', () => {
    expect(readSentBattery('{"level":0.5,"charging":true}')).toEqual({
      level: 0.5,
      charging: true,
    });
    expect(readSentBattery('nope')).toBeNull();
    expect(readSentBattery(null)).toBeNull();
  });
});
