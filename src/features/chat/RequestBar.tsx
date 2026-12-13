import { StyleSheet, View } from 'react-native';

import { Button, GlyphIcon, Icon, Text } from '@/ui/components';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

/**
 * Takes the composer's place on a message request sent to me (Signal / Instagram style):
 * nothing is shared until I accept, and replying is never needed to decline.
 */
export function RequestBar({
  name,
  busy,
  onAccept,
  onDelete,
  onBlock,
}: {
  name: string;
  busy: 'accept' | 'delete' | 'block' | null;
  onAccept: () => void;
  onDelete: () => void;
  onBlock: () => void;
}) {
  const t = useTheme();
  return (
    <View
      style={[styles.card, { backgroundColor: t.colors.surface, borderColor: t.colors.border }]}
      accessibilityLiveRegion="polite"
    >
      <View style={styles.head}>
        <GlyphIcon
          name="mail-unread-outline"
          size={18}
          color={t.colors.primary}
          bg={t.colors.primarySoft}
          style={styles.icon}
        />
        <View style={styles.flex}>
          <Text variant="bodyStrong" numberOfLines={1}>
            {`${name} quiere escribirte`}
          </Text>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            No son amigos ni comparten círculo.
          </Text>
        </View>
      </View>
      <View style={styles.actions}>
        <View style={styles.flex}>
          <Button
            label="Bloquear"
            variant="ghost"
            size="md"
            onPress={onBlock}
            loading={busy === 'block'}
            disabled={!!busy}
          />
        </View>
        <View style={styles.flex}>
          <Button
            label="Eliminar"
            variant="secondary"
            size="md"
            onPress={onDelete}
            loading={busy === 'delete'}
            disabled={!!busy}
          />
        </View>
        <View style={styles.flex}>
          <Button
            label="Aceptar"
            size="md"
            onPress={onAccept}
            loading={busy === 'accept'}
            disabled={!!busy}
          />
        </View>
      </View>
      <Text variant="caption" tone="subtle" numberOfLines={1} style={styles.center}>
        No sabrá que lo leíste hasta que aceptes.
      </Text>
    </View>
  );
}

/** Replaces the composer when I cannot write here (blocked, closed, waiting for an answer). */
export function ClosedComposer({
  note,
  action,
}: {
  note: string;
  action?: { label: string; onPress: () => void; busy?: boolean };
}) {
  const t = useTheme();
  return (
    <View
      style={[styles.closed, { backgroundColor: t.colors.surfaceAlt }]}
      accessibilityLiveRegion="polite"
    >
      <Icon name="lock-closed-outline" size={16} color={t.colors.muted} />
      <Text variant="caption" tone="muted" numberOfLines={1} style={styles.flex}>
        {note}
      </Text>
      {action ? (
        <Button
          label={action.label}
          variant="ghost"
          size="sm"
          fullWidth={false}
          onPress={action.onPress}
          loading={action.busy}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    padding: spacing.md,
    gap: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  closed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginHorizontal: spacing.md,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    minHeight: 48,
    borderRadius: radius.lg,
  },
});
