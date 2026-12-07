import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { Divider, Icon, ListRow, Text, type IconName } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

/** Floating header over the map: circle selector on the left, sharing state on the right. */
export function MapHeader({
  circleName,
  paused,
  onCircle,
  onLive,
  pickerOpen,
}: {
  circleName: string;
  paused: boolean;
  onCircle: () => void;
  onLive: () => void;
  pickerOpen: boolean;
}) {
  const t = useTheme();
  return (
    <View style={styles.row} pointerEvents="box-none">
      <HeaderPill
        onPress={onCircle}
        label={`Círculo ${circleName}`}
        hint="Cambiar de círculo o gestionarlos"
        expanded={pickerOpen}
        style={styles.circle}
      >
        <Icon name="people" size={20} color={t.colors.text} />
        <Text variant="bodyStrong" numberOfLines={1} style={styles.shrink}>
          {circleName}
        </Text>
        <Icon name={pickerOpen ? 'chevron-up' : 'chevron-down'} size={18} color={t.colors.muted} />
      </HeaderPill>
      <HeaderPill
        onPress={onLive}
        label={paused ? 'Ubicación en pausa' : 'Compartiendo ubicación en vivo'}
        hint="Pausar o reanudar"
      >
        <Icon
          name={paused ? 'pause-circle' : 'radio-outline'}
          size={20}
          color={paused ? t.colors.warn : t.colors.ok}
        />
        <Text variant="bodyStrong" color={paused ? t.colors.warn : t.colors.ok} numberOfLines={1}>
          {paused ? 'En pausa' : 'En vivo'}
        </Text>
        {paused ? null : <View style={[styles.dot, { backgroundColor: t.colors.ok }]} />}
      </HeaderPill>
    </View>
  );
}

function HeaderPill({
  children,
  onPress,
  label,
  hint,
  expanded,
  style,
}: {
  children: React.ReactNode;
  onPress: () => void;
  label: string;
  hint: string;
  expanded?: boolean;
  style?: object;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.pill,
        { backgroundColor: t.colors.elevated },
        t.shadows.md,
        style,
        pressed && styles.pressed,
      ]}
    >
      {children}
    </Pressable>
  );
}

/** Dropdown under the circle pill: switch circle, or go manage circles. */
export function CirclePicker({
  circles,
  current,
  onPick,
  onManage,
}: {
  circles: { id: string; name: string }[];
  current: string;
  onPick: (id: string) => void;
  onManage: () => void;
}) {
  const t = useTheme();
  return (
    <Animated.View
      entering={FadeInUp.duration(180)}
      style={[styles.picker, { backgroundColor: t.colors.elevated }, t.shadows.lg]}
      accessibilityRole="menu"
    >
      <Text variant="overline" tone="subtle" style={styles.pickerTitle}>
        Cambiar círculo
      </Text>
      {circles.map((c) => (
        <ListRow
          key={c.id}
          title={c.name}
          icon={(c.id === current ? 'checkmark-circle' : 'ellipse-outline') as IconName}
          chevron={false}
          onPress={() => onPick(c.id)}
        />
      ))}
      <Divider />
      <ListRow title="Gestionar círculos" icon="people-circle-outline" onPress={onManage} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
  },
  circle: { flexShrink: 1, marginRight: 'auto' },
  shrink: { flexShrink: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  pressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  picker: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    alignSelf: 'flex-start',
    minWidth: 240,
    maxWidth: '100%',
    paddingTop: spacing.sm,
  },
  pickerTitle: { paddingHorizontal: spacing.md, paddingBottom: spacing.xs },
});
