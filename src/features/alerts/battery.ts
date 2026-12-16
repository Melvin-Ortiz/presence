// Low battery notice (D35): once per discharge, when the phone drops to 10 % or less without
// charging, the circles hear about it before the person disappears from the map.
// The decision is pure so it can be tested; the task calls maybeAlertBattery.
import { liveCircleChats, sendEvent } from './send';

import { batteryAlert, batteryText, type BatteryReading } from './battery-rules';

const KEY = 'presence.battery_alerted.v1';
let sending = false;

export async function maybeAlertBattery(userId: string, b: BatteryReading): Promise<void> {
  const before = localStorage.getItem(KEY) === '1';
  const next = batteryAlert(b, before);
  if (!next.send) {
    if (next.alerted !== before) localStorage.setItem(KEY, next.alerted ? '1' : '0');
    return;
  }
  if (sending || b.level == null) return;
  sending = true;
  try {
    const chats = await liveCircleChats(userId);
    await sendEvent(
      userId,
      chats,
      'battery_low',
      { text: batteryText(b.level) },
      {
        battery: Math.round(b.level * 100) / 100,
      },
    );
    localStorage.setItem(KEY, '1');
  } catch {
    // Try again with the next fix.
  } finally {
    sending = false;
  }
}
