import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { isPaused, pauseLabel } from '@/location/pause';
import { formatAgo, isStale } from '@/location/time';
import { Avatar, Badge, Divider, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import { distanceMeters, formatDistance } from './geo';
import { batteryText, type MapMember } from './model';

export function memberStatus(m: MapMember): 'live' | 'stale' | 'off' {
  if (isPaused(m.sharing_paused_until) || !m.location) return 'off';
  return isStale(m.location.recorded_at) ? 'stale' : 'live';
}

/** Horizontal avatars shown in the collapsed sheet. */
export function AvatarRow({
  members,
  myId,
  onPick,
}: {
  members: MapMember[];
  myId: string;
  onPick: (m: MapMember) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={styles.people}>
        {members.map((m) => (
          <Pressable
            key={m.user_id}
            accessibilityRole="button"
            accessibilityLabel={`${m.user_id === myId ? 'Tú' : m.display_name}. Ver detalles`}
            onPress={() => {
              haptics.tap();
              onPick(m);
            }}
            style={({ pressed }) => [styles.person, pressed && styles.pressed]}
          >
            <Avatar
              name={m.display_name}
              url={m.avatar_url}
              emoji={m.avatar_emoji}
              color={m.color}
              size={52}
              ring
              status={memberStatus(m)}
            />
            <Text variant="caption" numberOfLines={1} style={styles.personName}>
              {m.user_id === myId ? 'Tú' : m.display_name.split(' ')[0]}
            </Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

/** Full list shown when the sheet is expanded: status, distance and battery per person. */
export function MemberList({
  members,
  myId,
  onPick,
}: {
  members: MapMember[];
  myId: string;
  onPick: (m: MapMember) => void;
}) {
  const t = useTheme();
  const me = members.find((m) => m.user_id === myId)?.location ?? null;
  return (
    <ScrollView contentContainerStyle={styles.list}>
      {members.map((m, i) => {
        const l = m.location;
        const status = memberStatus(m);
        const when =
          pauseLabel(m.sharing_paused_until) ??
          (l ? `Actualizado ${formatAgo(l.recorded_at)}` : 'Sin ubicación todavía');
        const distance =
          m.user_id !== myId && me && l ? formatDistance(distanceMeters(me, l)) : null;
        const battery = l ? batteryText(l.battery_level, l.is_charging) : null;
        return (
          <View key={m.user_id}>
            {i > 0 ? <Divider inset={64} /> : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={[m.display_name, when, distance, battery]
                .filter(Boolean)
                .join('. ')}
              onPress={() => {
                haptics.tap();
                onPick(m);
              }}
              style={({ pressed }) => [
                styles.row,
                pressed && { backgroundColor: t.colors.surfaceAlt },
              ]}
            >
              <Avatar
                name={m.display_name}
                url={m.avatar_url}
                emoji={m.avatar_emoji}
                color={m.color}
                size={44}
                status={status}
              />
              <View style={styles.flex}>
                <Text variant="label" numberOfLines={1}>
                  {m.user_id === myId ? `${m.display_name} (tú)` : m.display_name}
                </Text>
                <Text variant="caption" tone="muted" numberOfLines={1}>
                  {m.status_text ? `${m.status_text} · ${when}` : when}
                </Text>
              </View>
              <View style={styles.meta}>
                {distance ? (
                  <Text variant="caption" tone="primary">
                    {distance}
                  </Text>
                ) : null}
                {battery ? <Badge label={battery} icon="battery-half-outline" /> : null}
              </View>
            </Pressable>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  people: { flexDirection: 'row', gap: spacing.md, paddingTop: spacing.xs },
  person: { alignItems: 'center', gap: 4, width: 64 },
  personName: { maxWidth: 64 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
  list: { paddingVertical: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md - 4,
    minHeight: 60,
    paddingVertical: spacing.xs,
    borderRadius: 12,
  },
  meta: { alignItems: 'flex-end', gap: 4 },
});
