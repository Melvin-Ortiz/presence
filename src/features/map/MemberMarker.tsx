import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { isPaused } from '@/location/pause';
import { isStale } from '@/location/time';
import { Avatar, Icon } from '@/ui/components';
import { useTheme } from '@/ui/ThemeProvider';

import { movementIcon } from './geo';
import type { MapMember } from './model';

/** Expanding ring behind my own live location (only one pulse on the map, less noise). */
function Pulse({ color }: { color: string }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), -1);
  }, [p]);
  const style = useAnimatedStyle(() => ({
    opacity: 0.45 * (1 - p.value),
    transform: [{ scale: 0.8 + p.value * 0.9 }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.pulse, { backgroundColor: color }, style]} />
  );
}

/** Pin with the member's photo: colored ring and tail, grey and faded when stale. */
export function MemberMarker({
  member,
  selected,
  isMe,
}: {
  member: MapMember;
  selected: boolean;
  isMe: boolean;
}) {
  const t = useTheme();
  const stale = isStale(member.location?.recorded_at);
  const paused = isPaused(member.sharing_paused_until);
  const moving = movementIcon(member.location?.speed_mps);
  const ring = stale ? t.colors.subtle : member.color;
  const scale = useSharedValue(selected ? SELECTED_SCALE : 1);
  useEffect(() => {
    scale.value = withTiming(selected ? SELECTED_SCALE : 1, { duration: 180 });
  }, [selected, scale]);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={[styles.pin, stale && styles.stale, pop]}>
      <View style={styles.head}>
        {isMe && !stale && !paused ? <Pulse color={member.color} /> : null}
        {selected ? (
          <View
            pointerEvents="none"
            style={[styles.halo, { borderColor: member.color, backgroundColor: t.colors.surface }]}
          />
        ) : null}
        <View
          style={[
            styles.ring,
            { borderColor: ring, backgroundColor: t.colors.surface },
            t.shadows.md,
          ]}
        >
          <Avatar
            name={member.display_name}
            url={member.avatar_url}
            emoji={member.avatar_emoji}
            color={member.color}
            size={40}
          />
        </View>
        {moving ? (
          <View
            style={[styles.badge, { backgroundColor: member.color, borderColor: t.colors.surface }]}
          >
            <Icon name={moving} size={10} color="#FFFFFF" />
          </View>
        ) : null}
      </View>
      <View style={[styles.tail, { borderTopColor: ring }]} />
    </Animated.View>
  );
}

const SELECTED_SCALE = 1.12;

const styles = StyleSheet.create({
  halo: {
    position: 'absolute',
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 3,
    opacity: 0.9,
  },
  pin: { alignItems: 'center' },
  head: { alignItems: 'center', justifyContent: 'center' },
  pulse: { position: 'absolute', width: 52, height: 52, borderRadius: 26 },
  ring: { borderWidth: 3, borderRadius: 26, padding: 2 },
  badge: {
    position: 'absolute',
    right: -4,
    top: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  stale: { opacity: 0.6 },
});
