import { Linking, Platform, StyleSheet, Text, View } from 'react-native';

import { pauseLabel } from '@/location/pause';
import { formatAgo, isStale } from '@/location/time';
import { Avatar, Body, Button } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';

import {
  accuracyText,
  batteryText,
  clockTime,
  directionsFallbackUrl,
  directionsUrl,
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
      {details ? <Body>{details}</Body> : null}
      {limited ? <Text style={styles.limited}>{limited}</Text> : null}
      <View style={styles.actions}>
        {l && !isMe ? <Button label="Cómo llegar" onPress={() => openDirections(member)} /> : null}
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
