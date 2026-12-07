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
