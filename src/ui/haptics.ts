import * as Haptics from 'expo-haptics';

// Light feedback on taps; failures (no vibrator, simulator) are ignored.
export const haptics = {
  tap: () => void Haptics.selectionAsync().catch(() => {}),
  impact: () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}),
  success: () =>
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}),
  warning: () =>
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {}),
};
