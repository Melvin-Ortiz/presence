import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/ui/ThemeProvider';

import { BACKGROUND_ART } from './background-art';
import { ANIMATED, GRADIENTS, SOLIDS, type ChatBackground } from './backgrounds';

/** Two gradients over each other; the top one fades in and out, so the colors drift. */
function Drifting({ stops }: { stops: readonly [string, string, ...string[]] }) {
  const reduce = useReducedMotion();
  const o = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    o.set(
      withRepeat(withTiming(1, { duration: 6000, easing: Easing.inOut(Easing.sin) }), -1, true),
    );
  }, [o, reduce]);
  const top = useAnimatedStyle(() => ({ opacity: o.get() }));
  const reversed = [...stops].reverse() as unknown as readonly [string, string, ...string[]];
  return (
    <>
      <LinearGradient
        colors={stops}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View style={[StyleSheet.absoluteFill, top]}>
        <LinearGradient
          colors={reversed}
          start={{ x: 1, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </>
  );
}

/** Fills its parent with the chosen chat background. Nothing is drawn for the default. */
export function ChatBackdrop({ background }: { background: ChatBackground }) {
  const t = useTheme();
  const mode = t.scheme === 'dark' ? 'dark' : 'light';
  let body: React.ReactNode = null;
  switch (background.kind) {
    case 'solid': {
      const s = SOLIDS.find((x) => x.id === background.id);
      if (s) body = <View style={[StyleSheet.absoluteFill, { backgroundColor: s.color[mode] }]} />;
      break;
    }
    case 'gradient': {
      const g = GRADIENTS.find((x) => x.id === background.id);
      if (g)
        body = (
          <LinearGradient
            colors={g.stops[mode]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        );
      break;
    }
    case 'animated': {
      const a = ANIMATED.find((x) => x.id === background.id);
      if (a) body = <Drifting stops={a.stops[mode]} />;
      break;
    }
    case 'art': {
      const art = BACKGROUND_ART[background.id];
      if (art)
        body = <Image source={art[mode]} contentFit="cover" style={StyleSheet.absoluteFill} />;
      break;
    }
    case 'photo':
      body = (
        <>
          <Image
            source={{ uri: background.uri }}
            contentFit="cover"
            style={StyleSheet.absoluteFill}
          />
          {/* A light veil keeps the day labels and times readable over any photo. */}
          <View
            style={[
              StyleSheet.absoluteFill,
              { backgroundColor: mode === 'dark' ? 'rgba(0,0,0,0.35)' : 'rgba(255,255,255,0.25)' },
            ]}
          />
        </>
      );
      break;
  }
  if (!body) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {body}
    </View>
  );
}
