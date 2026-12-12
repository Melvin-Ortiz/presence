import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown } from 'react-native-reanimated';

import { Icon, type IconName } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { fontFamily, spacing } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/ThemeProvider';

import { messageSummary, QUICK_REACTIONS, type Message } from './model';

export type MessageAction = 'reply' | 'copy' | 'delete' | 'report';

/** Long-press menu: one-tap reactions plus reply / copy, and delete (mine) or report (theirs). */
export function MessageActions({
  message,
  mine,
  myReactions,
  onReact,
  onAction,
  onClose,
}: {
  message: Message | null;
  mine: boolean;
  myReactions: readonly string[];
  onReact: (emoji: string) => void;
  onAction: (action: MessageAction) => void;
  onClose: () => void;
}) {
  const styles = useStyles();
  const t = useTheme();
  const actions: { id: MessageAction; label: string; icon: IconName; danger?: boolean }[] = [
    { id: 'reply', label: 'Responder', icon: 'arrow-undo-outline' },
    ...(message?.kind === 'text'
      ? [{ id: 'copy' as const, label: 'Copiar texto', icon: 'copy-outline' as IconName }]
      : []),
    ...(mine
      ? [
          {
            id: 'delete' as const,
            label: 'Eliminar para todos',
            icon: 'trash-outline' as IconName,
            danger: true,
          },
        ]
      : message && !message.deleted_at
        ? [
            {
              id: 'report' as const,
              label: 'Reportar',
              icon: 'flag-outline' as IconName,
              danger: true,
            },
          ]
        : []),
  ];
  return (
    <Modal visible={!!message} transparent animationType="none" onRequestClose={onClose}>
      {/* A light fade and a short glide: a blur and a spring felt heavy, mostly on Android. */}
      <Animated.View entering={FadeIn.duration(120)} style={StyleSheet.absoluteFill}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Cerrar menú"
        >
          <View style={[StyleSheet.absoluteFill, styles.dim]} />
        </Pressable>
      </Animated.View>
      {message ? (
        <Animated.View
          entering={FadeInDown.duration(180).easing(Easing.out(Easing.cubic))}
          style={styles.sheet}
        >
          <Text style={styles.quote} numberOfLines={2}>
            {messageSummary(message)}
          </Text>
          <View style={styles.reactions} accessibilityRole="toolbar">
            {QUICK_REACTIONS.map((emoji) => {
              const active = myReactions.includes(emoji);
              return (
                <Pressable
                  key={emoji}
                  onPress={() => {
                    haptics.tap();
                    onReact(emoji);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={
                    active ? `Quitar reacción ${emoji}` : `Reaccionar con ${emoji}`
                  }
                  style={({ pressed }) => [
                    styles.reaction,
                    active && styles.reactionActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.emoji}>{emoji}</Text>
                </Pressable>
              );
            })}
          </View>
          {actions.map((a) => (
            <Pressable
              key={a.id}
              onPress={() => onAction(a.id)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.action, pressed && styles.pressedRow]}
            >
              <Icon name={a.icon} size={22} color={a.danger ? t.colors.danger : t.colors.text} />
              <Text style={[styles.actionLabel, a.danger && styles.danger]}>{a.label}</Text>
            </Pressable>
          ))}
        </Animated.View>
      ) : null}
    </Modal>
  );
}

const useStyles = makeStyles(({ colors, radius, shadows }) => ({
  dim: { backgroundColor: colors.overlay },
  sheet: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.xl,
    borderRadius: radius.xl,
    backgroundColor: colors.elevated,
    padding: spacing.md,
    gap: spacing.xs,
    ...shadows.lg,
  },
  quote: {
    color: colors.muted,
    fontFamily: fontFamily.regular,
    fontSize: 14,
    paddingHorizontal: spacing.xs,
    paddingBottom: spacing.sm,
  },
  reactions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: spacing.sm,
    marginBottom: spacing.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  reaction: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceAlt,
  },
  reactionActive: { backgroundColor: colors.primarySoft },
  pressed: { transform: [{ scale: 1.15 }] },
  emoji: { fontSize: 26 },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 48,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
  },
  pressedRow: { backgroundColor: colors.surfaceAlt },
  actionLabel: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 16 },
  danger: { color: colors.danger },
}));
