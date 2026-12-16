// Pure rules for the low battery notice (D35), tested without native modules.

export const LOW_BATTERY = 0.1;
/** Above this (or charging) the next drop alerts again. */
export const RESET_ABOVE = 0.2;

export type BatteryReading = { level: number | null; charging: boolean | null };

/** Whether to send now, and the new "already alerted" mark. */
export function batteryAlert(
  b: BatteryReading,
  alerted: boolean,
): { send: boolean; alerted: boolean } {
  if (b.level == null || !Number.isFinite(b.level)) return { send: false, alerted };
  if (b.charging || b.level > RESET_ABOVE) return { send: false, alerted: false };
  if (b.level <= LOW_BATTERY && !alerted) return { send: true, alerted: true };
  return { send: false, alerted };
}

/** "🔋 Me queda 9 % de batería." */
export function batteryText(level: number): string {
  return `🔋 Me queda ${Math.max(1, Math.round(level * 100))} % de batería.`;
}
