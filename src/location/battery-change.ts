// When the battery the circle sees is far enough from the phone's own reading to send a new
// row now, even standing still (plugging in, unplugging, a few percent). Pure, for tests.
import type { Battery } from './batch';

/** Points (0..1) the level may drift before the circle gets a new row without waiting. */
export const BATTERY_STEP = 0.05;

export function batteryChanged(sent: Battery | null, now: Battery): boolean {
  if (now.level == null && now.charging == null) return false;
  if (!sent) return true;
  if (now.charging != null && sent.charging != null && now.charging !== sent.charging) return true;
  if (now.level == null || sent.level == null) return now.level !== sent.level;
  return Math.abs(now.level - sent.level) >= BATTERY_STEP;
}

export function readSentBattery(raw: string | null): Battery | null {
  try {
    const v = JSON.parse(raw ?? 'null') as Battery | null;
    return v && typeof v === 'object'
      ? { level: v.level ?? null, charging: v.charging ?? null }
      : null;
  } catch {
    return null;
  }
}
