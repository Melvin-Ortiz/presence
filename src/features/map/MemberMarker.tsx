import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { isPaused } from '@/location/pause';
import { isStale } from '@/location/time';
import { mix, ringStops, withAlpha } from '@/ui/color';
import { Avatar, Icon, type IconName } from '@/ui/components';
import { useTheme } from '@/ui/ThemeProvider';

import { movementIcon } from './geo';
import type { MapMember } from './model';

/** Expanding ring behind my own live location (only one pulse on the map, less noise). */
function Pulse({ color }: { color: string }) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withRepeat(withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }), -1));
  }, [p]);
  const style = useAnimatedStyle(() => ({
    opacity: 0.4 * (1 - p.get()),
    transform: [{ scale: 0.85 + p.get() * 0.85 }],
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.pulse, { backgroundColor: color }, style]} />
  );
}

/**
 * Map pin: photo inside a gradient ring in the member's color with a surface-colored gap,
 * a teardrop tail in the ring's deep shade and a soft contact shadow on the ground. Selected
 * pins get a tinted halo and a short 1 → 1.08 pop; stale or paused pins turn grey with a
 * clock or pause badge; moving people show how they move.
 */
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
  const base = stale || paused ? t.colors.subtle : member.color;
  const [light, mid, deep] = ringStops(base);
  const badge: { icon: IconName; color: string } | null = paused
    ? { icon: 'pause', color: t.colors.subtle }
    : stale
      ? { icon: 'time', color: t.colors.warn }
      : moving
        ? { icon: moving, color: mix(member.color, '#000000', 0.15) }
        : null;

  const scale = useSharedValue(1);
  useEffect(() => {
    scale.set(
      selected
        ? withSequence(withTiming(1.14, { duration: 120 }), withTiming(1.08, { duration: 80 }))
        : withTiming(1, { duration: 160 }),
    );
  }, [selected, scale]);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Animated.View style={[styles.pin, pop]}>
      <View style={styles.head}>
        {isMe && !stale && !paused ? <Pulse color={member.color} /> : null}
        {selected ? (
          <View
            pointerEvents="none"
            style={[
              styles.halo,
              { backgroundColor: withAlpha(base, 0.18), borderColor: withAlpha(base, 0.55) },
            ]}
          />
        ) : null}
        <LinearGradient
          colors={[light, mid, deep]}
          start={{ x: 0.15, y: 0 }}
          end={{ x: 0.85, y: 1 }}
          style={[styles.ring, { shadowColor: deep }]}
        >
          <View style={[styles.gap, { backgroundColor: t.colors.surface }]}>
            <Avatar
              name={member.display_name}
              url={member.avatar_url}
              emoji={member.avatar_emoji}
              color={member.color}
              size={40}
            />
          </View>
        </LinearGradient>
        {badge ? (
          <View
            style={[styles.badge, { backgroundColor: badge.color, borderColor: t.colors.surface }]}
          >
            <Icon name={badge.icon} size={11} color="#FFFFFF" />
          </View>
        ) : null}
      </View>
      <View style={[styles.tail, { borderTopColor: deep }]} />
      <View style={styles.ground} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  pin: { alignItems: 'center' },
  head: { alignItems: 'center', justifyContent: 'center' },
  pulse: { position: 'absolute', width: 54, height: 54, borderRadius: 27 },
  halo: {
    position: 'absolute',
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 2,
  },
  ring: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.35,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  gap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    right: -3,
    top: -1,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tail: {
    width: 0,
    height: 0,
    marginTop: -3,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 11,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
  },
  ground: {
    width: 16,
    height: 5,
    borderRadius: 8,
    marginTop: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.28)',
  },
});
