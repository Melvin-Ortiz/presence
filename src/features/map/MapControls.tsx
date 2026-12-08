import { Pressable, StyleSheet, View } from 'react-native';

import { CountBadge, Icon, type IconName } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { useTheme } from '@/ui/ThemeProvider';

export const CONTROL_WIDTH = 50;

/**
 * Round floating control of the map (docs: "MapFloatingControl"): 50 dp solid surface with a
 * subtle shadow and a hairline edge so it reads on light and dark map styles alike. Optional
 * unread badge; `active` fills it with the primary color. The label is for screen readers.
 */
export function MapControl({
  icon,
  label,
  onPress,
  badge = 0,
  active,
  a11yLabel,
  iconRotation,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  badge?: number;
  active?: boolean;
  a11yLabel?: string;
  /** Degrees to turn the icon, e.g. so a compass needle keeps pointing north. */
  iconRotation?: number;
}) {
  const t = useTheme();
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
        styles.circle,
        {
          backgroundColor: active ? t.colors.primary : t.colors.elevated,
          borderColor: active ? t.colors.primary : t.colors.border,
        },
        t.shadows.md,
        pressed && styles.pressed,
      ]}
    >
      <View style={iconRotation ? { transform: [{ rotate: `${iconRotation}deg` }] } : undefined}>
        <Icon name={icon} size={23} color={active ? t.colors.onPrimary : t.colors.text} />
      </View>
      {badge > 0 ? (
        <View style={styles.badge} pointerEvents="none">
          <CountBadge count={badge} />
        </View>
      ) : null}
    </Pressable>
  );
}

/** Same control, used for the camera actions (locate / fit) that ride on top of the sheet. */
export function MapFab(props: {
  icon: IconName;
  label: string;
  onPress: () => void;
  iconRotation?: number;
}) {
  return <MapControl {...props} />;
}

const styles = StyleSheet.create({
  circle: {
    width: CONTROL_WIDTH,
    height: CONTROL_WIDTH,
    borderRadius: CONTROL_WIDTH / 2,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: { position: 'absolute', top: -4, right: -4 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.94 }] },
});
