import { Pressable, StyleSheet, View } from 'react-native';

import { CountBadge, Icon, Text, type IconName } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { fontFamily, radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

/** Labeled round control for the right edge of the map (icon + short word, never icon alone). */
export function MapControl({
  icon,
  label,
  onPress,
  badge = 0,
  active,
  a11yLabel,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  badge?: number;
  active?: boolean;
  a11yLabel?: string;
}) {
  const t = useTheme();
  const fg = active ? t.colors.onPrimary : t.colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11yLabel ?? label}
      accessibilityState={active === undefined ? undefined : { selected: active }}
      hitSlop={4}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: active ? t.colors.primary : t.colors.elevated },
        t.shadows.md,
        pressed && styles.pressed,
      ]}
    >
      <View>
        <Icon name={icon} size={22} color={active ? fg : t.colors.primary} />
        {badge > 0 ? <CountBadge count={badge} style={styles.badge} /> : null}
      </View>
      <Text
        variant="caption"
        color={fg}
        numberOfLines={1}
        maxFontSizeMultiplier={1.2}
        style={styles.label}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Small round button (locate / fit) that rides on top of the member sheet. */
export function MapFab({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.fab,
        { backgroundColor: t.colors.elevated },
        t.shadows.md,
        pressed && styles.pressed,
      ]}
    >
      <Icon name={icon} size={22} color={t.colors.primary} />
    </Pressable>
  );
}

export const CONTROL_WIDTH = 64;

const styles = StyleSheet.create({
  tile: {
    width: CONTROL_WIDTH,
    minHeight: CONTROL_WIDTH,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  label: { fontFamily: fontFamily.semibold, fontSize: 11, lineHeight: 14 },
  badge: { position: 'absolute', top: -8, right: -14 },
  fab: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.85, transform: [{ scale: 0.96 }] },
});
