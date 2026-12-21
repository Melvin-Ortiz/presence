import * as Battery from 'expo-battery';

import type { Battery as BatteryInfo } from './batch';

export async function readBattery(): Promise<BatteryInfo> {
  try {
    const p = await Battery.getPowerStateAsync();
    const charging =
      p.batteryState === Battery.BatteryState.CHARGING ||
      p.batteryState === Battery.BatteryState.FULL;
    return { level: p.batteryLevel, charging };
  } catch {
    return { level: null, charging: null };
  }
}

/**
 * Calls back with the fresh battery each time its level or charging state changes (plugging
 * in, unplugging, every percent). Returns the unsubscribe.
 */
export function onBatteryChange(listener: (b: BatteryInfo) => void): () => void {
  const refresh = () => void readBattery().then(listener);
  try {
    const level = Battery.addBatteryLevelListener(refresh);
    const state = Battery.addBatteryStateListener(refresh);
    return () => {
      level.remove();
      state.remove();
    };
  } catch {
    return () => undefined;
  }
}
