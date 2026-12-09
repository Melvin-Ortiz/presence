// Animated halos shared across Presence: location ripples, perspective ground waves, a soft
// glow and a rotating gradient ring. One clock per component on the UI thread (Reanimated),
// centered by construction, and still (one calm frame) when "Reduce motion" is on.
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { mix, withAlpha } from './color';

/** 0 → 1 forever (linear), or a fixed value with reduced motion or when inactive. */
function useClock(duration: number, active = true, still = 0.45): SharedValue<number> {
  const reduced = useReducedMotion();
  const p = useSharedValue(still);
  useEffect(() => {
    if (reduced || !active) {
      cancelAnimation(p);
      p.set(still);
      return;
    }
    p.set(0);
    p.set(withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1));
    return () => cancelAnimation(p);
  }, [duration, active, reduced, p, still]);
  return p;
}

function Wave({
  clock,
  index,
  count,
  size,
  color,
  stroke,
  fill,
  from,
  to,
  maxOpacity,
}: {
  clock: SharedValue<number>;
  index: number;
  count: number;
  size: number;
  color: string;
  stroke: number;
  fill: number;
  from: number;
  to: number;
  maxOpacity: number;
}) {
  const style = useAnimatedStyle(() => {
    const phase = (clock.get() + index / count) % 1;
    // Ease out the growth; fade in quickly, then out slowly.
    const grow = 1 - (1 - phase) * (1 - phase);
    const fade = phase < 0.12 ? phase / 0.12 : 1 - (phase - 0.12) / 0.88;
    return {
      opacity: maxOpacity * fade,
      transform: [{ scale: from + (to - from) * grow }],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.abs,
        {
          width: size,
          height: size,
          left: -size / 2,
          top: -size / 2,
          borderRadius: size / 2,
          borderWidth: stroke,
          borderColor: color,
          backgroundColor: withAlpha(color, fill),
        },
        style,
      ]}
    />
  );
}

/**
 * Expanding location ripples centered on the parent's center point. Put it inside a
 * container of any size: the waves are drawn around its middle.
 */
export function Ripples({
  size,
  color,
  count = 3,
  duration = 2800,
  active = true,
  stroke = 1.5,
  fill = 0.08,
  from = 0.35,
  to = 1,
  maxOpacity = 0.7,
  style,
}: {
  /** Diameter of the largest wave. */
  size: number;
  color: string;
  count?: number;
  duration?: number;
  active?: boolean;
  stroke?: number;
  fill?: number;
  from?: number;
  to?: number;
  maxOpacity?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const clock = useClock(duration, active);
  return (
    <View pointerEvents="none" style={[styles.center0, style]}>
      {Array.from({ length: count }, (_, i) => (
        <Wave
          key={i}
          clock={clock}
          index={i}
          count={count}
          size={size}
          color={color}
          stroke={stroke}
          fill={fill}
          from={from}
          to={to}
          maxOpacity={maxOpacity}
        />
      ))}
    </View>
  );
}

/** One soft layer of a live pulse: a translucent disc whose edge fades out. */
function PulseLayer({
  clock,
  index,
  count,
  size,
  color,
  reach,
  strength,
}: {
  clock: SharedValue<number>;
  index: number;
  count: number;
  size: number;
  color: string;
  reach: number;
  strength: number;
}) {
  const style = useAnimatedStyle(() => {
    const phase = (clock.get() + index / count) % 1;
    const grow = 1 - (1 - phase) * (1 - phase) * (1 - phase);
    // Breathe in fast, dissolve slowly: the layer is gone before it travels far.
    const fade = phase < 0.18 ? phase / 0.18 : Math.pow(1 - (phase - 0.18) / 0.82, 1.6);
    return { opacity: strength * fade, transform: [{ scale: 0.92 + (reach - 0.92) * grow }] };
  });
  // Soft edge: a few concentric discs, more opaque toward the middle.
  const steps = [1, 0.9, 0.8];
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.abs, { width: 0, height: 0, left: 0, top: 0 }, style]}
    >
      {steps.map((k) => (
        <View
          key={k}
          style={[
            styles.abs,
            {
              width: size * k,
              height: size * k,
              left: (-size * k) / 2,
              top: (-size * k) / 2,
              borderRadius: size,
              backgroundColor: withAlpha(color, 0.22),
            },
          ]}
        />
      ))}
    </Animated.View>
  );
}

/**
 * "Live" heartbeat for a photo: translucent layers in the person's color swell gently from
 * behind it and dissolve within a short distance. Centered on the parent's center.
 */
export function LivePulse({
  size,
  color,
  count = 2,
  duration = 2400,
  reach = 1.42,
  strength = 1,
  active = true,
  style,
}: {
  /** Diameter of the photo the pulse comes from. */
  size: number;
  color: string;
  count?: number;
  duration?: number;
  /** How far a layer swells, relative to the photo (1.42 = 21 % beyond each side). */
  reach?: number;
  strength?: number;
  active?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const clock = useClock(duration, active, 0.3);
  return (
    <View pointerEvents="none" style={[styles.center0, style]}>
      {Array.from({ length: count }, (_, i) => (
        <PulseLayer
          key={i}
          clock={clock}
          index={i}
          count={count}
          size={size}
          color={color}
          reach={reach}
          strength={strength}
        />
      ))}
    </View>
  );
}

/**
 * Soft radial glow faked with many stacked, barely visible discs (no blur, no SVG): each step is
 * too faint to read as an edge, so together they fade out smoothly.
 */
const GLOW_STEPS = Array.from({ length: 18 }, (_, i) => 1 - i * 0.05);

export function Glow({
  size,
  color,
  strength = 1,
  style,
}: {
  size: number;
  color: string;
  strength?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const steps = GLOW_STEPS;
  return (
    <View pointerEvents="none" style={[styles.center0, style]}>
      {steps.map((k) => (
        <View
          key={k}
          style={[
            styles.abs,
            {
              width: size * k,
              height: size * k,
              left: (-size * k) / 2,
              top: (-size * k) / 2,
              borderRadius: size,
              backgroundColor: withAlpha(color, 0.02 * strength),
            },
          ]}
        />
      ))}
    </View>
  );
}

/**
 * Location waves lying on the ground under an object (a logo, a pin), seen in perspective:
 * a lit core, a rim and ripples that travel outward. Centered horizontally in its box.
 */
export function GroundHalo({
  width,
  color,
  active = true,
  style,
}: {
  width: number;
  color: string;
  active?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const height = width * 0.34;
  const core = width * 0.36;
  return (
    <View
      pointerEvents="none"
      style={[{ width, height, alignItems: 'center', justifyContent: 'center' }, style]}
    >
      {/* Flatten a circular world into an ellipse: everything inside shares the perspective. */}
      <View style={{ width, height: width, transform: [{ scaleY: 0.34 }] }}>
        <View style={[StyleSheet.absoluteFill, styles.centerBox]}>
          <Ripples
            size={width}
            color={color}
            count={3}
            duration={3200}
            active={active}
            stroke={2}
            fill={0.06}
            from={0.3}
            to={1}
            maxOpacity={0.8}
          />
          <Glow size={width * 0.7} color={color} strength={1.2} />
          <LinearGradient
            colors={[mix(color, '#FFFFFF', 0.55), color, mix(color, '#000000', 0.25)]}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.8, y: 1 }}
            style={{ width: core, height: core, borderRadius: core / 2, opacity: 0.9 }}
          />
          <View style={[StyleSheet.absoluteFill, styles.centerBox]}>
            <View
              style={{
                width: core * 0.62,
                height: core * 0.62,
                borderRadius: core,
                backgroundColor: withAlpha('#FFFFFF', 0.55),
              }}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

/**
 * A gradient ring that slowly turns around its content: the highlight travels along the
 * border. Used for "live" photos and for the brand halo.
 */
export function SpinRing({
  size,
  stroke,
  colors,
  gapColor,
  gap = 0,
  duration = 6000,
  active = true,
  children,
}: {
  size: number;
  stroke: number;
  colors: readonly [string, string, ...string[]];
  /** Color between the ring and the content (usually the surface). */
  gapColor?: string;
  gap?: number;
  duration?: number;
  active?: boolean;
  children?: ReactNode;
}) {
  const clock = useClock(duration, active, 0.125);
  const turn = useAnimatedStyle(() => ({
    transform: [{ rotate: `${clock.get() * 360}deg` }],
  }));
  const inner = size - 2 * stroke;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={[StyleSheet.absoluteFill, { borderRadius: size / 2, overflow: 'hidden' }, turn]}
      >
        <LinearGradient
          colors={colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <View
        style={{
          width: inner,
          height: inner,
          borderRadius: inner / 2,
          backgroundColor: gapColor,
          alignItems: 'center',
          justifyContent: 'center',
          padding: gap,
        }}
      >
        {children}
      </View>
    </View>
  );
}

/** Stops for a turning ring in one color: deep → color → bright highlight → color → deep. */
export function spinStops(hex: string): [string, string, string, string, string] {
  return [mix(hex, '#000000', 0.3), hex, mix(hex, '#FFFFFF', 0.65), hex, mix(hex, '#000000', 0.3)];
}

const styles = StyleSheet.create({
  abs: { position: 'absolute' },
  // A zero-size anchor: children placed at -size/2 are centered on the parent's center.
  center0: { position: 'absolute', left: '50%', top: '50%', width: 0, height: 0 },
  centerBox: { alignItems: 'center', justifyContent: 'center' },
});
