import * as Updates from 'expo-updates';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePendingUpdate, useUpdateSheetDismissed } from '@/lib/app-updates';

import { Icon, Text } from './components';
import { haptics } from './haptics';
import { radius, spacing } from './theme';
import { useTheme } from './ThemeProvider';

/**
 * Appears when a downloaded `ask` update was postponed; one tap restarts into it. Other
 * updates apply by themselves as the person enters the app, with no banner.
 */
export function UpdateBanner() {
  const { pending, ask, id } = usePendingUpdate();
  const sheetClosed = useUpdateSheetDismissed();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  // After the sheet was closed: the sheet and this banner never show together.
  if (!pending || !ask || sheetClosed !== id) return null;
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + spacing.lg }]}>
      <Animated.View entering={FadeInDown.duration(240)}>
        <Pressable
          accessibilityRole="button"
          accessibilityHint="Reinicia la app con la versión nueva"
          onPress={() => {
            haptics.impact();
            void Updates.reloadAsync();
          }}
          style={({ pressed }) => [
            styles.pill,
            { backgroundColor: t.colors.primary },
            t.shadows.lg,
            pressed && styles.pressed,
          ]}
        >
          <Icon name="sparkles" size={18} color={t.colors.onPrimary} />
          <Text variant="label" color={t.colors.onPrimary}>
            Nueva versión lista · Toca para aplicar
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 90 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
  },
  pressed: { opacity: 0.85 },
});
