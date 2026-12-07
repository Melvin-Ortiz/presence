import * as Haptics from 'expo-haptics';

import { readHapticsEnabled, saveHapticsEnabled } from './preferences';

let enabled = readHapticsEnabled();

export function setHapticsEnabled(on: boolean): void {
  enabled = on;
  saveHapticsEnabled(on);
}

export function hapticsEnabled(): boolean {
  return enabled;
}

function run(fn: () => Promise<void>) {
  if (enabled) void fn().catch(() => {});
}

// Light feedback on taps; failures (no vibrator, simulator) are ignored.
export const haptics = {
  tap: () => run(() => Haptics.selectionAsync()),
  impact: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  warning: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)),
};
