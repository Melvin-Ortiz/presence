import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useOnline } from '@/lib/network';

import { Icon, Text } from './components';
import { radius, spacing } from './theme';
import { useTheme } from './ThemeProvider';

/**
 * Floating notice while the phone has no internet. Queries pause and the location queue
 * keeps the points until the connection returns (docs/02, "Sin conexión").
 */
export function OfflineBanner() {
  const online = useOnline();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  if (online) return null;
  return (
    <View pointerEvents="none" style={[styles.wrap, { top: insets.top + spacing.xs }]}>
      <Animated.View
        entering={FadeInUp.duration(220)}
        exiting={FadeOutUp.duration(180)}
        style={[styles.pill, { backgroundColor: t.colors.text }, t.shadows.md]}
        accessibilityRole="alert"
        accessibilityLiveRegion="assertive"
      >
        <Icon name="cloud-offline" size={16} color={t.colors.background} />
        <Text variant="label" color={t.colors.background}>
          Sin conexión · se enviará al volver
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 100 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
  },
});
