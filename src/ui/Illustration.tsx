import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { PixelRatio, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { frameArt } from './art-frame';
import { withAlpha } from './color';
import { ILLUSTRATIONS, type IllustrationName } from './illustrations';
import { useTheme } from './ThemeProvider';

const FLOAT_MS = 3400;

/**
 * One of the product illustrations (assets/images/illustrations), in the version for the active
 * theme. Quality: the PNG is drawn whole, at most one image pixel per screen pixel (never
 * upscaled), decoded as full 32-bit color on Android so gradients do not band, and resized by the
 * platform with its high-quality downscaler. On top of the art, in code: a soft halo in the brand
 * color behind it, an entrance (rise and fade in) and a slow idle float with a breathing halo.
 * With "Reduce motion" on there is only a fade.
 */
export function Illustration({
  name,
  height,
  maxWidth,
  motion = 'float',
  halo = true,
  priority = 'normal',
  delay = 0,
  style,
}: {
  name: IllustrationName;
  /** Height of the slot, in dp. The visible art fits inside it, centered. */
  height: number;
  /** Width of the slot; defaults to the width available. */
  maxWidth?: number;
  motion?: 'float' | 'still';
  halo?: boolean;
  priority?: 'low' | 'normal' | 'high';
  /** Entrance delay, in ms, to stagger it after a title. */
  delay?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  const dark = t.scheme === 'dark';
  const art = ILLUSTRATIONS[name][dark ? 'dark' : 'light'];
  const [slotWidth, setSlotWidth] = useState(0);
  const width = maxWidth ? Math.min(maxWidth, slotWidth) : slotWidth;
  const frame = width > 0 ? frameArt(art, width, height, PixelRatio.get()) : null;

  const reduced = useReducedMotion();
  const enter = useSharedValue(0);
  const float = useSharedValue(0);

  useEffect(() => {
    enter.set(
      withDelay(
        delay,
        withTiming(1, { duration: reduced ? 200 : 620, easing: Easing.out(Easing.cubic) }),
      ),
    );
    if (!reduced && motion === 'float') {
      const half = { duration: FLOAT_MS / 2, easing: Easing.inOut(Easing.sin) };
      float.set(
        withDelay(
          delay + 620,
          withRepeat(withSequence(withTiming(1, half), withTiming(0, half)), -1),
        ),
      );
    }
    return () => {
      cancelAnimation(enter);
      cancelAnimation(float);
    };
  }, [delay, enter, float, motion, reduced]);

  const artStyle = useAnimatedStyle(() => {
    const e = enter.get();
    return {
      opacity: e,
      transform: reduced
        ? []
        : [{ translateY: (1 - e) * 14 - float.get() * 6 }, { scale: 0.96 + e * 0.04 }],
    };
  });
  const haloStyle = useAnimatedStyle(() => ({
    opacity: enter.get(),
    transform: [{ scale: 0.9 + enter.get() * 0.1 + float.get() * 0.05 }],
  }));

  // A circle behind the art: as wide as square-ish art, but no taller than wide art (auth header).
  const haloSize = frame
    ? Math.min(Math.max(frame.contentWidth, frame.contentHeight) * 0.95, frame.contentHeight * 1.2)
    : 0;

  return (
    <View
      style={[styles.slot, { height }, maxWidth ? { maxWidth } : null, style]}
      onLayout={(e) => setSlotWidth(e.nativeEvent.layout.width)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    >
      {frame && halo ? (
        <Animated.View
          style={[
            styles.halo,
            {
              width: haloSize,
              height: haloSize,
              borderRadius: haloSize / 2,
              left: (width - haloSize) / 2,
              top: (height - haloSize) / 2,
              backgroundColor: withAlpha(t.colors.primary, dark ? 0.12 : 0.06),
            },
            haloStyle,
          ]}
        >
          <View
            style={[
              styles.haloCore,
              {
                width: haloSize * 0.62,
                height: haloSize * 0.62,
                borderRadius: haloSize * 0.31,
                backgroundColor: withAlpha(t.colors.accent, dark ? 0.16 : 0.07),
              },
            ]}
          />
        </Animated.View>
      ) : null}
      {frame ? (
        <Animated.View
          style={[
            styles.art,
            { left: frame.left, top: frame.top, width: frame.width, height: frame.height },
            artStyle,
          ]}
        >
          <Image
            source={art.source}
            style={styles.fill}
            contentFit="fill"
            decodeFormat="argb"
            allowDownscaling
            priority={priority}
            transition={{ duration: 220, effect: 'cross-dissolve' }}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { width: '100%', alignSelf: 'center', overflow: 'visible' },
  halo: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  haloCore: {},
  art: { position: 'absolute' },
  fill: { width: '100%', height: '100%' },
});
