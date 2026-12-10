import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Avatar, Divider, Icon, Text, type IconName } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

export type PersonCard = {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  avatar_emoji: string | null;
  color: string;
};

/** A person in a list: avatar, name, one muted line and a trailing slot. */
export function PersonRow({
  person,
  subtitle,
  subtitleTone = 'muted',
  right,
  onPress,
  first,
  hint,
}: {
  person: PersonCard;
  subtitle?: string | null;
  subtitleTone?: 'muted' | 'primary';
  right?: ReactNode;
  onPress?: () => void;
  first?: boolean;
  hint?: string;
}) {
  const t = useTheme();
  return (
    <View>
      {first ? null : <Divider inset={76} />}
      <Pressable
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={subtitle ? `${person.display_name}, ${subtitle}` : person.display_name}
        accessibilityHint={hint}
        onPress={
          onPress
            ? () => {
                haptics.tap();
                onPress();
              }
            : undefined
        }
        disabled={!onPress}
        style={({ pressed }) => [styles.row, pressed && { backgroundColor: t.colors.surfaceAlt }]}
      >
        <Avatar
          name={person.display_name}
          url={person.avatar_url}
          emoji={person.avatar_emoji}
          color={person.color}
          size={44}
          ring
        />
        <View style={styles.text}>
          <Text variant="bodyStrong" numberOfLines={1}>
            {person.display_name}
          </Text>
          {subtitle ? (
            <Text variant="caption" tone={subtitleTone} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {right}
      </Pressable>
    </View>
  );
}

/** Small round action used at the end of a row (accept, decline, add, cancel). */
export function RoundAction({
  icon,
  label,
  onPress,
  tone = 'soft',
  busy,
  disabled,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  tone?: 'solid' | 'soft' | 'outline';
  busy?: boolean;
  disabled?: boolean;
}) {
  const t = useTheme();
  const bg =
    tone === 'solid' ? t.colors.primary : tone === 'soft' ? t.colors.primarySoft : 'transparent';
  const fg =
    tone === 'solid' ? t.colors.onPrimary : tone === 'soft' ? t.colors.primary : t.colors.muted;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: !!busy, disabled: !!disabled }}
      hitSlop={6}
      disabled={busy || disabled}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.action,
        { backgroundColor: bg, borderColor: tone === 'outline' ? t.colors.border : bg },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      {busy ? <ActivityIndicator color={fg} /> : <Icon name={icon} size={18} color={fg} />}
    </Pressable>
  );
}

/** Pill-shaped text action at the end of a row ("Agregar", "Enviada"). */
export function PillAction({
  label,
  icon,
  onPress,
  active,
  busy,
  disabled,
}: {
  label: string;
  icon: IconName;
  onPress?: () => void;
  /** Filled (call to action) vs outlined (done / secondary). */
  active?: boolean;
  busy?: boolean;
  disabled?: boolean;
}) {
  const t = useTheme();
  const fg = active ? t.colors.onPrimary : t.colors.muted;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: !!busy, disabled: !!disabled || !onPress }}
      disabled={busy || disabled || !onPress}
      onPress={
        onPress
          ? () => {
              haptics.tap();
              onPress();
            }
          : undefined
      }
      hitSlop={6}
      style={({ pressed }) => [
        styles.pill,
        active
          ? { backgroundColor: t.colors.primary, borderColor: t.colors.primary }
          : { borderColor: t.colors.border },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      {busy ? (
        <ActivityIndicator size="small" color={fg} />
      ) : (
        <>
          <Icon name={icon} size={15} color={fg} />
          <Text variant="label" color={fg}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

/** Card that groups rows, with an optional overline title above it. */
export function ListCard({ title, children }: { title?: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={styles.block}>
      {title ? (
        <Text variant="overline" tone="subtle" style={styles.label}>
          {title}
        </Text>
      ) : null}
      <View
        style={[styles.card, { backgroundColor: t.colors.surface, borderColor: t.colors.border }]}
      >
        {children}
      </View>
    </View>
  );
}

/** Small reassurance line under a list (shield icon + text). */
export function FootNote({ children }: { children: string }) {
  const t = useTheme();
  return (
    <View style={styles.footer}>
      <Icon name="shield-checkmark-outline" size={14} color={t.colors.subtle} />
      <Text variant="caption" tone="subtle" style={styles.flex}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md - 4,
    minHeight: 68,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  text: { flex: 1, gap: 3 },
  action: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 34,
    minWidth: 92,
    justifyContent: 'center',
    paddingHorizontal: spacing.sm + 4,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.45 },
  block: { gap: spacing.sm },
  label: { paddingHorizontal: spacing.xs },
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.xs },
});
