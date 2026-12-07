import { StyleSheet, View } from 'react-native';

import { isStale } from '@/location/time';
import { Avatar } from '@/ui/components';
import { colors } from '@/ui/theme';

import type { MapMember } from './model';

export function MemberMarker({ member, selected }: { member: MapMember; selected: boolean }) {
  const stale = isStale(member.location?.recorded_at);
  return (
    <View
      style={[
        styles.ring,
        { borderColor: stale ? colors.muted : member.color },
        selected && styles.selected,
        stale && styles.stale,
      ]}
    >
      <Avatar name={member.display_name} url={member.avatar_url} color={member.color} size={40} />
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { borderWidth: 3, borderRadius: 26, padding: 2, backgroundColor: colors.background },
  selected: { transform: [{ scale: 1.15 }] },
  stale: { opacity: 0.55 },
});
