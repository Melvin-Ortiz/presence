import { StyleSheet, View } from 'react-native';

import { isStale } from '@/location/time';
import { Avatar } from '@/ui/components';
import { useTheme } from '@/ui/ThemeProvider';

import type { MapMember } from './model';

/** Pin with the member's photo: colored ring and tail, grey and faded when stale. */
export function MemberMarker({ member, selected }: { member: MapMember; selected: boolean }) {
  const t = useTheme();
  const stale = isStale(member.location?.recorded_at);
  const ring = stale ? t.colors.subtle : member.color;
  return (
    <View style={[styles.pin, selected && styles.selected, stale && styles.stale]}>
      <View
        style={[
          styles.ring,
          { borderColor: ring, backgroundColor: t.colors.surface },
          t.shadows.md,
        ]}
      >
        <Avatar name={member.display_name} url={member.avatar_url} color={member.color} size={40} />
      </View>
      <View style={[styles.tail, { borderTopColor: ring }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  pin: { alignItems: 'center' },
  ring: { borderWidth: 3, borderRadius: 26, padding: 2 },
  tail: {
    width: 0,
    height: 0,
    marginTop: -1,
    borderLeftWidth: 7,
    borderRightWidth: 7,
    borderTopWidth: 9,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  selected: { transform: [{ scale: 1.18 }] },
  stale: { opacity: 0.6 },
});
