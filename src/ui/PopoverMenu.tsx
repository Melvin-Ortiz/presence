// Overflow menu anchored to the top-right corner (the "⋮" of a screen header). Opens from that
// corner with a short scale and fade, closes the same way before it goes away, and dims the
// screen only slightly: a menu, not a modal decision.
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { SheetAction } from './ActionSheet';
import { Icon, Text } from './components';
import { haptics } from './haptics';
import { spacing } from './theme';
import { makeStyles, useTheme } from './ThemeProvider';
import { useOverlayTransition } from './useOverlayTransition';

const OPEN_MS = 170;
const CLOSE_MS = 120;

export function PopoverMenu({
  visible,
  title,
  subtitle,
  actions,
  onClose,
}: {
  visible: boolean;
  title?: string;
  subtitle?: string;
  actions: readonly SheetAction[];
  onClose: () => void;
}) {
  const s = useStyles();
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { mounted, progress: p } = useOverlayTransition(visible, OPEN_MS, CLOSE_MS);

  const card = useAnimatedStyle(() => ({
    opacity: p.get(),
    transform: [{ translateY: -6 * (1 - p.get()) }, { scale: 0.9 + 0.1 * p.get() }],
  }));
  const dim = useAnimatedStyle(() => ({ opacity: p.get() }));

  if (!mounted) return null;
  const firstDanger = actions.findIndex((a) => a.danger);

  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[StyleSheet.absoluteFill, s.dim, dim]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Cerrar menú"
        />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal
        style={[s.card, { top: insets.top + 50, transformOrigin: 'top right' }, card]}
      >
        {title ? (
          <View style={s.head}>
            <Text variant="label" numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text variant="caption" tone="subtle" numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        ) : null}
        {actions.map((a, i) => (
          <View key={a.id}>
            {i === firstDanger && i > 0 ? <View style={s.sep} /> : null}
            <Pressable
              accessibilityRole="menuitem"
              accessibilityHint={a.hint}
              onPress={() => {
                haptics.tap();
                onClose();
                a.onPress();
              }}
              style={({ pressed }) => [s.item, pressed && { backgroundColor: t.colors.surfaceAlt }]}
            >
              <Icon name={a.icon} size={20} color={a.danger ? t.colors.danger : t.colors.muted} />
              <Text
                variant="body"
                color={a.danger ? t.colors.danger : t.colors.text}
                style={styles.flex}
              >
                {a.label}
              </Text>
            </Pressable>
          </View>
        ))}
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });

const useStyles = makeStyles(({ colors, radius, shadows, scheme }) => ({
  dim: { backgroundColor: scheme === 'dark' ? 'rgba(0,0,0,0.35)' : 'rgba(15,23,42,0.12)' },
  card: {
    position: 'absolute',
    right: spacing.sm,
    minWidth: 236,
    maxWidth: 300,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.lg,
    backgroundColor: colors.elevated,
    borderWidth: scheme === 'dark' ? StyleSheet.hairlineWidth : 0,
    borderColor: colors.border,
    ...shadows.lg,
  },
  head: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs + 2,
    paddingBottom: spacing.sm,
    marginBottom: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 48,
    paddingHorizontal: spacing.md,
  },
  sep: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginVertical: spacing.xs,
  },
}));
