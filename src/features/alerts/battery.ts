// Low battery notice (D35): once per discharge, when the phone drops to 10 % or less without
// charging, the circles hear about it before the person disappears from the map.
// The decision is pure so it can be tested; the location upload calls maybeAlertBattery.
import { batteryAlert, batteryText, type BatteryReading } from './battery-rules';
import { sendAlert } from './outbox';

const KEY = 'presence.battery_alerted.v1';

export async function maybeAlertBattery(b: BatteryReading): Promise<void> {
  const before = localStorage.getItem(KEY) === '1';
  const next = batteryAlert(b, before);
  if (next.alerted !== before) localStorage.setItem(KEY, next.alerted ? '1' : '0');
  if (!next.send || b.level == null) return;
  // Marked first: the outbox keeps it until there is signal, so it is never sent twice.
  await sendAlert({
    event: 'battery_low',
    target: { kind: 'live' },
    text: batteryText(b.level),
    extra: { battery: Math.round(b.level * 100) / 100 },
  });
}
