import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Avatar, Divider, Icon, Skeleton, Text } from '@/ui/components';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import { mateSubtitle, type Mate } from './people';

export function MateAvatar({
  mate,
  size = 44,
  ring,
}: {
  mate: Mate;
  size?: number;
  ring?: boolean;
}) {
  return (
    <Avatar
      name={mate.display_name}
      url={mate.avatar_url}
      emoji={mate.avatar_emoji}
      color={mate.color}
      size={size}
      ring={ring}
    />
  );
}

/** A person in a picker list: avatar, name, status or shared circles, and a trailing slot. */
export function MateListRow({
  mate,
  right,
  onPress,
  first,
  role = 'button',
  checked,
  hint,
}: {
  mate: Mate;
  right: ReactNode;
  onPress?: () => void;
  first?: boolean;
  role?: 'button' | 'checkbox';
  checked?: boolean;
  hint?: string;
}) {
  const t = useTheme();
  const subtitle = mateSubtitle(mate);
  return (
    <View>
      {first ? null : <Divider inset={76} />}
      <Pressable
        accessibilityRole={role}
        accessibilityState={role === 'checkbox' ? { checked: !!checked } : undefined}
        accessibilityLabel={subtitle ? `${mate.display_name}, ${subtitle}` : mate.display_name}
        accessibilityHint={hint}
        onPress={onPress}
        disabled={!onPress}
        style={({ pressed }) => [styles.row, pressed && { backgroundColor: t.colors.surfaceAlt }]}
      >
        <MateAvatar mate={mate} ring />
        <View style={styles.text}>
          <Text variant="bodyStrong" numberOfLines={1}>
            {mate.display_name}
          </Text>
          {subtitle ? (
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {right}
      </Pressable>
    </View>
  );
}

/** The people I talked to last, as large tappable avatars. */
export function RecentStrip({
  mates,
  onPick,
  busyId,
}: {
  mates: Mate[];
  onPick: (m: Mate) => void;
  busyId?: string | null;
}) {
  const t = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.stripScroll}
      contentContainerStyle={styles.strip}
    >
      {mates.map((m) => (
        <Pressable
          key={m.user_id}
          accessibilityRole="button"
          accessibilityLabel={`Abrir chat con ${m.display_name}`}
          onPress={() => onPick(m)}
          disabled={!!busyId}
          style={({ pressed }) => [styles.recent, pressed && styles.pressed]}
        >
          <View style={busyId === m.user_id ? styles.busy : undefined}>
            <MateAvatar mate={m} size={60} ring />
          </View>
          <Text variant="caption" numberOfLines={1} style={styles.recentName}>
            {m.display_name.split(' ')[0]}
          </Text>
        </Pressable>
      ))}
      <View style={[styles.recentEnd, { borderColor: t.colors.border }]} />
    </ScrollView>
  );
}

/** Placeholder rows while the people load, the same height as the real ones. */
export function PeopleSkeleton({ rows = 4 }: { rows?: number }) {
  const t = useTheme();
  return (
    <View
      style={[styles.skeleton, { backgroundColor: t.colors.surface, borderColor: t.colors.border }]}
    >
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={styles.row}>
          <Skeleton width={44} height={44} rounded={22} />
          <View style={styles.text}>
            <Skeleton width="50%" />
            <Skeleton width="30%" height={10} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** "Nobody matches" inside a list card. */
export function NoMatch({ query }: { query: string }) {
  const t = useTheme();
  return (
    <View style={styles.noMatch}>
      <Icon name="search-outline" size={22} color={t.colors.subtle} />
      <Text tone="muted" align="center">
        {query.trim() ? `Nadie coincide con «${query.trim()}».` : 'Nadie en este círculo.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md - 4,
    minHeight: 68,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  text: { flex: 1, gap: 3 },
  stripScroll: { marginHorizontal: -spacing.lg, flexGrow: 0 },
  strip: { gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: 2 },
  recent: { alignItems: 'center', width: 68, gap: 6 },
  recentName: { maxWidth: 68 },
  recentEnd: { width: 1 },
  busy: { opacity: 0.5 },
  pressed: { opacity: 0.75, transform: [{ scale: 0.96 }] },
  skeleton: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  noMatch: { alignItems: 'center', gap: spacing.xs, padding: spacing.lg },
});
