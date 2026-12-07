import { useQuery } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, StyleSheet, Text, View } from 'react-native';

import { openDirectChat } from '@/features/chat/api';
import { toUserMessage } from '@/lib/errors';

import { pauseLabel } from '@/location/pause';
import { formatAgo, isStale } from '@/location/time';
import { Avatar, Body, Button, ErrorText } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';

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
}: {
  member: MapMember;
  isMe: boolean;
  onCenter: () => void;
  onClose: () => void;
}) {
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

  return (
    <View style={styles.card} accessibilityViewIsModal>
      <View style={styles.header}>
        <Avatar name={member.display_name} url={member.avatar_url} color={member.color} size={48} />
        <View style={styles.headerText}>
          <Text style={styles.name} accessibilityRole="header">
            {isMe ? `${member.display_name} (tú)` : member.display_name}
          </Text>
          {paused ? <Body muted>{paused}</Body> : null}
          {!paused && l ? (
            <Body muted>
              {isStale(l.recorded_at)
                ? `Sin actualizar desde las ${clockTime(l.recorded_at)} (${formatAgo(l.recorded_at)})`
                : `Actualizado ${formatAgo(l.recorded_at)}`}
            </Body>
          ) : null}
          {!paused && !l ? <Body muted>Todavía no ha compartido su ubicación.</Body> : null}
        </View>
      </View>
      {address.data && !paused ? <Body>{address.data}</Body> : null}
      {details ? <Body>{details}</Body> : null}
      {limited ? <Text style={styles.limited}>{limited}</Text> : null}
      <ErrorText>{chatError}</ErrorText>
      <View style={styles.actions}>
        {!isMe ? <Button label="Escribir" onPress={onWrite} loading={opening} /> : null}
        {l && !isMe ? (
          <Button label="Cómo llegar" variant="secondary" onPress={() => openDirections(member)} />
        ) : null}
        {l ? <Button label="Centrar en el mapa" variant="secondary" onPress={onCenter} /> : null}
        <Button label="Cerrar" variant="secondary" onPress={onClose} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: 16,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  headerText: { flex: 1, gap: spacing.xs },
  name: { fontSize: 20, fontWeight: '700', color: colors.text },
  limited: { color: colors.warn, fontWeight: '600' },
  actions: { gap: spacing.sm },
});
