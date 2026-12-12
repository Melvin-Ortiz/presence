import { useMemo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Icon } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { useTheme } from '@/ui/ThemeProvider';

/** How far the bubble must travel to reply, and the most it moves. */
export const REPLY_AT = 56;
const MAX_PULL = 80;

/** Pull distance with resistance past the reply point, like WhatsApp. */
export function pullFor(dx: number): number {
  'worklet';
  if (dx <= 0) return 0;
  if (dx <= REPLY_AT) return dx;
  return Math.min(MAX_PULL, REPLY_AT + (dx - REPLY_AT) * 0.35);
}

/**
 * Swipe a message to the right to reply. Vertical moves still scroll the list (the pan only
 * starts after a clear horizontal move), and a short haptic marks the point of no return.
 */
export function SwipeToReply({
  enabled,
  onReply,
  children,
}: {
  enabled: boolean;
  onReply: () => void;
  children: ReactNode;
}) {
  const t = useTheme();
  const x = useSharedValue(0);
  const armed = useSharedValue(false);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .enabled(enabled)
        .activeOffsetX(14)
        .failOffsetX(-14)
        .failOffsetY([-12, 12])
        .onUpdate((e) => {
          x.set(pullFor(e.translationX));
          const past = e.translationX >= REPLY_AT;
          if (past !== armed.get()) {
            armed.set(past);
            if (past) haptics.tap();
          }
        })
        .onEnd(() => {
          if (armed.get()) onReply();
        })
        .onFinalize(() => {
          armed.set(false);
          x.set(withTiming(0, { duration: 180 }));
        }),
    [enabled, onReply, x, armed],
  );

  const bubble = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  const icon = useAnimatedStyle(() => ({
    opacity: interpolate(x.get(), [16, REPLY_AT], [0, 1], 'clamp'),
    transform: [{ scale: interpolate(x.get(), [16, REPLY_AT], [0.6, 1], 'clamp') }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <View>
        <Animated.View pointerEvents="none" style={[styles.icon, icon]}>
          <View style={[styles.iconBg, { backgroundColor: t.colors.surfaceAlt }]}>
            <Icon name="arrow-undo" size={16} color={t.colors.muted} />
          </View>
        </Animated.View>
        <Animated.View style={bubble}>{children}</Animated.View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  icon: { position: 'absolute', left: 4, top: 0, bottom: 0, justifyContent: 'center' },
  iconBg: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
