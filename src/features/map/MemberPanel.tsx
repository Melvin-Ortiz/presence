import { useQuery } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { openDirectChat } from '@/features/chat/api';
import { toUserMessage } from '@/lib/errors';
import { isPaused, pauseLabel } from '@/location/pause';
import { Avatar, Badge, ErrorText, Icon, IconButton, Text, type IconName } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { fontFamily, radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import { memberStatus } from './MemberList';
import {
  accuracyText,
  directionsFallbackUrl,
  directionsUrl,
  formatAddress,
  limitedReason,
  speedText,
  type MapMember,
} from './model';
import { batteryChip, presenceOf, updatedLabel } from './presentation';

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

/** Reverse-geocoded street for a member, rounded so GPS jitter does not re-query. */
function useAddress(member: MapMember) {
  const l = member.location;
  const lat3 = l ? Math.round(l.lat * 1000) / 1000 : null;
  const lng3 = l ? Math.round(l.lng * 1000) / 1000 : null;
  return useQuery({
    queryKey: ['address', lat3, lng3],
    queryFn: async () =>
      formatAddress((await Location.reverseGeocodeAsync({ latitude: lat3!, longitude: lng3! }))[0]),
    enabled: lat3 != null && lng3 != null && !isPaused(member.sharing_paused_until),
    staleTime: Infinity,
    retry: false,
  });
}

/**
 * The member in focus at the top of the sheet: photo with status, name, what they are doing
 * or where they are, and two chips (presence, battery) that never rely on color alone.
 */
export function FocusRow({
  member,
  isMe,
  onPress,
  onClose,
}: {
  member: MapMember;
  isMe: boolean;
  onPress?: () => void;
  onClose?: () => void;
}) {
  const address = useAddress(member);
  const presence = presenceOf(member);
  const l = member.location;
  const battery = l ? batteryChip(l.battery_level, l.is_charging) : null;
  const name = isMe ? `${member.display_name} (tú)` : member.display_name;
  const where =
    pauseLabel(member.sharing_paused_until) ?? member.status_text ?? address.data ?? null;
  const body = (
    <>
      <Avatar
        name={member.display_name}
        url={member.avatar_url}
        emoji={member.avatar_emoji}
        color={member.color}
        size={48}
        ring
        status={memberStatus(member)}
      />
      <View style={styles.focusText}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {name}
        </Text>
        {where ? (
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {where}
          </Text>
        ) : null}
        <Text variant="caption" tone="subtle" numberOfLines={1}>
          {updatedLabel(member)}
        </Text>
      </View>
      <View style={styles.chips}>
        <Badge
          label={presence.label}
          tone={presence.tone}
          icon={presence.tone === 'ok' ? 'radio-button-on' : 'time-outline'}
        />
        {battery ? <Badge label={battery.label} icon={battery.icon} /> : null}
      </View>
      {onClose ? (
        <IconButton icon="close" label="Cerrar detalles" size={36} onPress={onClose} />
      ) : null}
    </>
  );
  const a11y = [
    name,
    presence.label,
    where,
    updatedLabel(member),
    battery && `Batería ${battery.label}`,
  ]
    .filter(Boolean)
    .join('. ');
  if (!onPress) {
    return (
      <View style={styles.focus} accessible accessibilityLabel={a11y}>
        {body}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      accessibilityHint="Ver detalles"
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [styles.focus, pressed && { opacity: 0.8 }]}
    >
      {body}
    </Pressable>
  );
}

/** Extra details and actions shown under the focus row when a member is selected. */
export function MemberDetail({
  member,
  isMe,
  following,
  onCenter,
  onFollow,
}: {
  member: MapMember;
  isMe: boolean;
  following: boolean;
  onCenter: () => void;
  onFollow: () => void;
}) {
  const t = useTheme();
  const l = member.location;
  const address = useAddress(member);
  const [chatError, setChatError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const limited = limitedReason(member.permission_status);
  const details = l ? [accuracyText(l.accuracy_m), speedText(l.speed_mps)].filter(Boolean) : [];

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

  return (
    <View style={styles.detail}>
      {address.data && member.status_text ? (
        <InfoLine icon="location-outline" text={address.data} />
      ) : null}
      {details.length ? (
        <InfoLine icon="information-circle-outline" text={details.join(' · ')} />
      ) : null}
      {limited ? <Badge tone="warn" icon="warning-outline" label={limited} /> : null}
      <ErrorText>{chatError}</ErrorText>
      <View style={styles.actions}>
        {l ? <Action icon="locate" label="Centrar" onPress={onCenter} /> : null}
        {isMe ? (
          <>
            <Action
              icon="pause-circle-outline"
              label="Pausar"
              onPress={() => router.push('/pause')}
            />
            <Action
              icon="person-circle-outline"
              label="Perfil"
              onPress={() => router.push('/settings/profile')}
            />
          </>
        ) : (
          <>
            {l ? (
              <Action
                icon={following ? 'stop-circle-outline' : 'navigate-circle-outline'}
                label={following ? 'Dejar' : 'Seguir'}
                a11yLabel={following ? 'Dejar de seguir' : `Seguir a ${member.display_name}`}
                active={following}
                onPress={onFollow}
              />
            ) : null}
            <Action icon="chatbubble-ellipses" label="Chat" onPress={onWrite} busy={opening} />
            {l ? (
              <Action
                icon="navigate"
                label="Ruta"
                a11yLabel="Cómo llegar"
                onPress={() => void openDirections(member)}
              />
            ) : null}
          </>
        )}
      </View>
      <View style={[styles.sep, { backgroundColor: t.colors.border }]} />
    </View>
  );
}

function InfoLine({ icon, text }: { icon: IconName; text: string }) {
  const t = useTheme();
  return (
    <View style={styles.info}>
      <Icon name={icon} size={16} color={t.colors.muted} />
      <Text variant="caption" tone="muted" style={styles.flex}>
        {text}
      </Text>
    </View>
  );
}

function Action({
  icon,
  label,
  a11yLabel,
  onPress,
  busy,
  active,
}: {
  icon: IconName;
  label: string;
  a11yLabel?: string;
  onPress: () => void;
  busy?: boolean;
  active?: boolean;
}) {
  const t = useTheme();
  const fg = active ? t.colors.onPrimary : t.colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11yLabel ?? label}
      accessibilityState={{ busy: !!busy, selected: !!active }}
      disabled={busy}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      style={({ pressed }) => [
        styles.action,
        { backgroundColor: active ? t.colors.primary : t.colors.primarySoft },
        pressed && styles.pressed,
      ]}
    >
      {busy ? <ActivityIndicator color={fg} /> : <Icon name={icon} size={22} color={fg} />}
      <Text
        variant="caption"
        color={fg}
        numberOfLines={1}
        maxFontSizeMultiplier={1.3}
        style={styles.actionLabel}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  focus: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 4, minHeight: 64 },
  focusText: { flex: 1, gap: 1 },
  chips: { alignItems: 'flex-end', gap: 4 },
  detail: { gap: spacing.sm + 2, paddingTop: spacing.sm },
  info: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    minHeight: 60,
    borderRadius: radius.md,
    paddingHorizontal: 2,
  },
  actionLabel: { fontFamily: fontFamily.semibold },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
  sep: { height: StyleSheet.hairlineWidth, marginTop: spacing.xs },
});
