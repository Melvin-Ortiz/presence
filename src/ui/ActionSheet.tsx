import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { Icon, type IconName, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { spacing } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/ThemeProvider';
import { useOverlayTransition } from '@/ui/useOverlayTransition';

export type SheetAction = {
  id: string;
  label: string;
  icon: IconName;
  hint?: string;
  danger?: boolean;
  onPress: () => void;
};

/** Floating bottom menu with a header and a list of actions. */
export function ActionSheet({
  visible,
  title,
  subtitle,
  header,
  actions,
  onClose,
}: {
  visible: boolean;
  title?: string;
  subtitle?: string;
  header?: ReactNode;
  actions: readonly SheetAction[];
  onClose: () => void;
}) {
  const styles = useStyles();
  const t = useTheme();
  const { mounted, progress } = useOverlayTransition(visible, 240, 180);
  const dimStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));
  const sheetStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, progress.get() * 2),
    transform: [{ translateY: 48 * (1 - progress.get()) }],
  }));
  if (!mounted) return null;
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[StyleSheet.absoluteFill, dimStyle]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Cerrar menú"
        >
          <BlurView intensity={25} tint={t.scheme} style={[StyleSheet.absoluteFill, styles.dim]} />
        </Pressable>
      </Animated.View>
      {mounted ? (
        <Animated.View accessibilityViewIsModal style={[styles.sheet, sheetStyle]}>
          {header}
          {title ? (
            <View style={styles.head}>
              <Text variant="bodyStrong" numberOfLines={1}>
                {title}
              </Text>
              {subtitle ? (
                <Text variant="caption" tone="muted" numberOfLines={2}>
                  {subtitle}
                </Text>
              ) : null}
            </View>
          ) : null}
          {actions.map((a) => (
            <Pressable
              key={a.id}
              onPress={() => {
                haptics.tap();
                onClose();
                a.onPress();
              }}
              accessibilityRole="button"
              accessibilityHint={a.hint}
              style={({ pressed }) => [styles.action, pressed && styles.pressedRow]}
            >
              <View
                style={[
                  styles.iconWrap,
                  { backgroundColor: a.danger ? t.colors.dangerSoft : t.colors.surfaceAlt },
                ]}
              >
                <Icon name={a.icon} size={20} color={a.danger ? t.colors.danger : t.colors.text} />
              </View>
              <View style={styles.flex}>
                <Text variant="label" color={a.danger ? t.colors.danger : t.colors.text}>
                  {a.label}
                </Text>
                {a.hint ? (
                  <Text variant="caption" tone="subtle" numberOfLines={1}>
                    {a.hint}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          ))}
        </Animated.View>
      ) : null}
    </Modal>
  );
}

const useStyles = makeStyles(({ colors, radius, shadows }) => ({
  flex: { flex: 1 },
  dim: { backgroundColor: colors.overlay },
  sheet: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.xl,
    borderRadius: radius.xl,
    backgroundColor: colors.elevated,
    padding: spacing.sm + 4,
    gap: 2,
    ...shadows.lg,
  },
  head: {
    gap: 2,
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm + 4,
    marginBottom: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    minHeight: 52,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressedRow: { backgroundColor: colors.surfaceAlt },
}));
