import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { isPaused } from '@/location/pause';
import { isStale } from '@/location/time';
import { mix, ringStops, withAlpha } from '@/ui/color';
import { Avatar, Icon, type IconName } from '@/ui/components';
import { Glow, LivePulse, SpinRing, spinStops } from '@/ui/Halo';
import { useTheme } from '@/ui/ThemeProvider';

import { movementIcon } from './geo';
import type { MapMember } from './model';

/**
 * Map pin: photo inside a gradient ring in the member's color with a surface-colored gap,
 * a teardrop tail in the ring's deep shade and a soft contact shadow on the ground. Live pins
 * breathe soft translucent layers in their color (a bit more for me) and their ring's highlight turns slowly; selected pins
 * get a glow, a crisp outline and a short 1 → 1.08 pop; stale or paused pins turn grey and
 * still, with a clock or pause badge; moving people show how they move.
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
  const live = !stale && !paused;
  const base = live ? member.color : t.colors.subtle;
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

  const face = (
    <Avatar
      name={member.display_name}
      url={member.avatar_url}
      emoji={member.avatar_emoji}
      color={member.color}
      size={FACE}
    />
  );

  return (
    <Animated.View style={[styles.pin, pop]}>
      <View style={styles.head}>
        {selected ? <Glow size={96} color={base} strength={1.6} /> : null}
        {live ? (
          <LivePulse
            size={52}
            color={member.color}
            count={isMe ? 3 : 2}
            duration={isMe ? 2200 : 2800}
            reach={isMe ? 1.5 : 1.38}
            strength={isMe ? 1 : 0.8}
          />
        ) : null}
        {selected ? (
          <View
            pointerEvents="none"
            style={[styles.halo, { borderColor: withAlpha(base, 0.75) }]}
          />
        ) : null}
        <View style={[styles.ring, { shadowColor: deep }]}>
          {live ? (
            <SpinRing
              size={52}
              stroke={RING_STROKE}
              colors={spinStops(member.color)}
              gapColor={t.colors.surface}
              duration={isMe ? 5000 : 8000}
            >
              {face}
            </SpinRing>
          ) : (
            <LinearGradient
              colors={[light, mid, deep]}
              start={{ x: 0.15, y: 0 }}
              end={{ x: 0.85, y: 1 }}
              style={styles.staticRing}
            >
              <View style={[styles.gap, { backgroundColor: t.colors.surface }]}>{face}</View>
            </LinearGradient>
          )}
        </View>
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

// A thin ring that touches the photo: no dark gap, so the picture fills the pin.
const RING_STROKE = 2.5;
const FACE = 52 - 2 * RING_STROKE;

const styles = StyleSheet.create({
  pin: { alignItems: 'center' },
  head: { alignItems: 'center', justifyContent: 'center' },
  halo: {
    position: 'absolute',
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
  },
  ring: {
    width: 52,
    height: 52,
    borderRadius: 26,
    shadowOpacity: 0.35,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 5,
  },
  staticRing: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gap: {
    width: FACE,
    height: FACE,
    borderRadius: FACE / 2,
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
