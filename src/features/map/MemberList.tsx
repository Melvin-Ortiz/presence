import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { isPaused, pauseLabel } from '@/location/pause';
import { isStale } from '@/location/time';
import { Avatar, Divider, Icon, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { fontFamily, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import { distanceMeters, formatDistance } from './geo';
import { approximateText, type MapMember } from './model';
import { batteryChip, shortAgo } from './presentation';

export function memberStatus(m: MapMember): 'live' | 'stale' | 'off' {
  if (isPaused(m.sharing_paused_until) || !m.location) return 'off';
  return isStale(m.location.recorded_at) ? 'stale' : 'live';
}

/** Horizontal avatars of the collapsed sheet: tap to select and center a person. */
export function AvatarRow({
  members,
  myId,
  selectedId,
  onPick,
}: {
  members: MapMember[];
  myId: string;
  selectedId: string | null;
  onPick: (m: MapMember) => void;
}) {
  const t = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.people}
    >
      {members.map((m) => {
        const mine = m.user_id === myId;
        const on = m.user_id === selectedId;
        return (
          <Pressable
            key={m.user_id}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`${mine ? 'Tú' : m.display_name}. Ver en el mapa`}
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
              size={56}
              ring
              status={memberStatus(m)}
            />
            <Text
              variant="caption"
              numberOfLines={1}
              color={on ? t.colors.primary : t.colors.text}
              style={[styles.personName, on && styles.bold]}
            >
              {mine ? 'Tú' : m.display_name.split(' ')[0]}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/**
 * One person in the open sheet (docs: "MemberListItem"). Two lines that never fight for room:
 * name and battery on top, what they are doing, distance and freshness below.
 */
export function MemberListItem({
  member,
  isMe,
  from,
  onPress,
}: {
  member: MapMember;
  isMe: boolean;
  from: { lat: number; lng: number } | null;
  onPress: () => void;
}) {
  const t = useTheme();
  const l = member.location;
  const status = memberStatus(member);
  const paused = pauseLabel(member.sharing_paused_until);
  const when = l ? shortAgo(l.recorded_at) : null;
  const distance = !isMe && from && l ? formatDistance(distanceMeters(from, l)) : null;
  const battery = l ? batteryChip(l.battery_level, l.is_charging) : null;
  const low = !!l && l.battery_level != null && l.battery_level < 0.2 && !l.is_charging;
  const doing = paused ?? member.status_text ?? (l ? null : 'Sin ubicación todavía');
  const approx = l && !paused ? approximateText(l.accuracy_m) : null;
  const second = [doing ?? approx, distance].filter(Boolean).join(' · ');
  const name = isMe ? `${member.display_name} (tú)` : member.display_name;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[
        name,
        doing ?? approx,
        distance,
        when && `Actualizado ${when.toLowerCase()}`,
        battery && `Batería ${battery.label}`,
      ]
        .filter(Boolean)
        .join('. ')}
      accessibilityHint="Ver detalles y centrar en el mapa"
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: t.colors.surfaceAlt }]}
    >
      <Avatar
        name={member.display_name}
        url={member.avatar_url}
        emoji={member.avatar_emoji}
        color={member.color}
        size={50}
        ring
        status={status}
      />
      <View style={styles.body}>
        <View style={styles.line}>
          <Text variant="bodyStrong" numberOfLines={1} style={styles.shrink}>
            {name}
          </Text>
          {battery ? (
            <View style={styles.meta}>
              <Icon
                name={battery.icon}
                plain
                size={16}
                color={low ? t.colors.danger : l?.is_charging ? t.colors.ok : t.colors.muted}
              />
              <Text
                variant="caption"
                color={low ? t.colors.danger : t.colors.muted}
                style={styles.num}
              >
                {battery.label}
              </Text>
            </View>
          ) : null}
        </View>
        <View style={styles.line}>
          <Text variant="caption" tone="muted" numberOfLines={2} style={styles.shrink}>
            {second || 'Compartiendo ubicación'}
          </Text>
          {when ? (
            <Text
              variant="caption"
              color={status === 'stale' ? t.colors.warn : t.colors.subtle}
              style={styles.num}
            >
              {when}
            </Text>
          ) : null}
        </View>
      </View>
      <Icon name="chevron-forward" size={18} color={t.colors.subtle} />
    </Pressable>
  );
}

/** Full list of the open sheet. */
export function MemberList({
  members,
  myId,
  onPick,
  hideMe = false,
}: {
  members: MapMember[];
  myId: string;
  onPick: (m: MapMember) => void;
  /** True when "me" is already pinned above the list (map sheet), so it isn't shown twice. */
  hideMe?: boolean;
}) {
  const from = members.find((m) => m.user_id === myId)?.location ?? null;
  const shown = hideMe ? members.filter((m) => m.user_id !== myId) : members;
  if (shown.length === 0)
    return (
      <View style={styles.list}>
        <Text variant="caption" tone="muted" align="center" style={styles.alone}>
          Aún no hay nadie más en este círculo.
        </Text>
      </View>
    );
  return (
    <View style={styles.list}>
      {shown.map((m, i) => (
        <View key={m.user_id}>
          {i > 0 ? <Divider inset={66} /> : null}
          <MemberListItem
            member={m}
            isMe={m.user_id === myId}
            from={from}
            onPress={() => onPick(m)}
          />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  shrink: { flexShrink: 1 },
  bold: { fontFamily: fontFamily.semibold },
  people: { flexDirection: 'row', gap: spacing.sm + 4, paddingVertical: spacing.xs },
  person: { alignItems: 'center', gap: 6, width: 64 },
  personName: { maxWidth: 64 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.96 }] },
  list: { paddingBottom: spacing.sm },
  alone: { paddingVertical: spacing.md },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    minHeight: 76,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.xs,
    marginHorizontal: -spacing.xs,
    borderRadius: 14,
  },
  body: { flex: 1, gap: 3 },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 3, marginLeft: 'auto' },
  num: { marginLeft: 'auto', fontVariant: ['tabular-nums'] },
});
