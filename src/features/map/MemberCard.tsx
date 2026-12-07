import { useQuery } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { openDirectChat } from '@/features/chat/api';
import { toUserMessage } from '@/lib/errors';
import { pauseLabel } from '@/location/pause';
import { formatAgo, isStale } from '@/location/time';
import { Avatar, Badge, ErrorText, Icon, IconButton, Text, type IconName } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { fontFamily, radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import {
  accuracyText,
  batteryText,
  clockTime,
  directionsFallbackUrl,
  directionsUrl,
  formatAddress,
  limitedReason,
  speedText,
  type MapMember,
} from './model';

async function openDirections(member: MapMember) {
  const l = member.location;
  if (!l) return;
  const url = directionsUrl(Platform.OS === 'ios' ? 'ios' : 'android', l.lat, l.lng);
  try {
    await Linking.openURL(url);
  } catch {
    await Linking.openURL(directionsFallbackUrl(l.lat, l.lng, member.display_name));
  }
}

export function MemberCard({
  member,
  isMe,
  onCenter,
  onClose,
  onFollow,
  following = false,
}: {
  member: MapMember;
  isMe: boolean;
  onCenter: () => void;
  onClose: () => void;
  onFollow?: () => void;
  following?: boolean;
}) {
  const t = useTheme();
  const l = member.location;
  const [chatError, setChatError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  // Rounded so small GPS jitter does not re-query the geocoder.
  const lat3 = l ? Math.round(l.lat * 1000) / 1000 : null;
  const lng3 = l ? Math.round(l.lng * 1000) / 1000 : null;
  const address = useQuery({
    queryKey: ['address', lat3, lng3],
    queryFn: async () =>
      formatAddress((await Location.reverseGeocodeAsync({ latitude: lat3!, longitude: lng3! }))[0]),
    enabled: lat3 != null && lng3 != null,
    staleTime: Infinity,
    retry: false,
  });

  async function onWrite() {
    setOpening(true);
    setChatError(null);
    try {
      const id = await openDirectChat(member.user_id);
      router.push({ pathname: '/chats/[id]', params: { id } });
    } catch (e) {
      setChatError(toUserMessage(e));
    } finally {
      setOpening(false);
    }
  }
  const paused = pauseLabel(member.sharing_paused_until);
  const limited = limitedReason(member.permission_status);
  const details = l
    ? [
        accuracyText(l.accuracy_m),
        speedText(l.speed_mps),
        batteryText(l.battery_level, l.is_charging),
      ]
        .filter(Boolean)
        .join(' · ')
    : '';

  const stale = l ? isStale(l.recorded_at) : false;
  const status = paused
    ? paused
    : l
      ? stale
        ? `Sin actualizar desde las ${clockTime(l.recorded_at)} (${formatAgo(l.recorded_at)})`
        : `Actualizado ${formatAgo(l.recorded_at)}`
      : 'Todavía no ha compartido su ubicación.';

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: t.colors.elevated, borderColor: t.colors.border },
        t.shadows.lg,
      ]}
      accessibilityViewIsModal
    >
      <View style={styles.header}>
        <Avatar
          name={member.display_name}
          url={member.avatar_url}
          emoji={member.avatar_emoji}
          color={member.color}
          size={52}
          ring
          status={paused || !l ? 'off' : stale ? 'stale' : 'live'}
        />
        <View style={styles.headerText}>
          <Text variant="heading" numberOfLines={1} accessibilityRole="header">
            {isMe ? `${member.display_name} (tú)` : member.display_name}
          </Text>
          {member.status_text ? (
            <Text variant="caption" tone="primary" numberOfLines={1}>
              {member.status_text}
            </Text>
          ) : null}
          <Text variant="caption" tone="muted">
            {status}
          </Text>
        </View>
        <IconButton icon="close" label="Cerrar" size={36} onPress={onClose} />
      </View>
      {address.data && !paused ? (
        <View style={styles.infoRow}>
          <Icon name="location-outline" size={16} color={t.colors.muted} />
          <Text variant="label" style={styles.flex}>
            {address.data}
          </Text>
        </View>
      ) : null}
      {details ? (
        <View style={styles.infoRow}>
          <Icon name="information-circle-outline" size={16} color={t.colors.muted} />
          <Text variant="caption" tone="muted" style={styles.flex}>
            {details}
          </Text>
        </View>
      ) : null}
      {limited ? <Badge tone="warn" icon="warning-outline" label={limited} /> : null}
      <ErrorText>{chatError}</ErrorText>
      <View style={styles.actions}>
        {!isMe ? (
          <ActionTile
            icon="chatbubble-ellipses"
            label="Escribir"
            onPress={onWrite}
            busy={opening}
          />
        ) : null}
        {l && !isMe ? (
          <ActionTile icon="navigate" label="Cómo llegar" onPress={() => openDirections(member)} />
        ) : null}
        {l && onFollow && !isMe ? (
          <ActionTile
            icon={following ? 'stop-circle-outline' : 'navigate-circle-outline'}
            label={following ? 'Dejar de seguir' : 'Seguir'}
            onPress={onFollow}
          />
        ) : null}
        {l ? <ActionTile icon="locate" label="Centrar" onPress={onCenter} /> : null}
      </View>
    </View>
  );
}

function ActionTile({
  icon,
  label,
  onPress,
  busy,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  busy?: boolean;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: !!busy }}
      disabled={busy}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: t.colors.primarySoft },
        pressed && styles.pressed,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={t.colors.primary} />
      ) : (
        <Icon name={icon} size={22} color={t.colors.primary} />
      )}
      <Text variant="caption" tone="primary" style={styles.tileLabel}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: {
    gap: spacing.sm + 4,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
  },
  header: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  headerText: { flex: 1, gap: 2 },
  infoRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  actions: { flexDirection: 'row', gap: spacing.sm },
  tile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: 64,
    borderRadius: radius.md,
  },
  tileLabel: { fontFamily: fontFamily.semibold },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
});
