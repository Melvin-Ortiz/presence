import { useEffect, useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { withAlpha } from '@/ui/color';
import { Icon, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { fontFamily, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import type { VoiceRecorderApi } from './useVoiceRecorder';
import { CANCEL_DX, displayWaveform, formatVoiceDuration, LOCK_DY, VOICE_WARN_MS } from './voice';
import { forgetVoice, toggleVoice, useVoiceSnapshot } from './voice-player';

const LIVE_BARS = 28;

/** Pulsing red dot shown while the microphone is on. */
function RecDot() {
  const t = useTheme();
  const o = useSharedValue(1);
  useEffect(() => {
    o.set(
      withRepeat(withTiming(0.2, { duration: 600, easing: Easing.inOut(Easing.quad) }), -1, true),
    );
  }, [o]);
  const style = useAnimatedStyle(() => ({ opacity: o.get() }));
  return <Animated.View style={[styles.recDot, { backgroundColor: t.colors.danger }, style]} />;
}

function Timer({ ms }: { ms: number }) {
  const t = useTheme();
  return (
    <Text style={[styles.timer, { color: ms >= VOICE_WARN_MS ? t.colors.danger : t.colors.text }]}>
      {formatVoiceDuration(ms)}
    </Text>
  );
}

/**
 * The mic (or send) button at the right of the composer. Hold to record; while holding,
 * slide left to cancel or up to lock. With a screen reader on, a tap starts hands-free.
 */
export function VoiceMicButton({
  voice,
  screenReader,
  dx,
  dy,
}: {
  voice: VoiceRecorderApi;
  screenReader: boolean;
  dx: ReturnType<typeof useSharedValue<number>>;
  dy: ReturnType<typeof useSharedValue<number>>;
}) {
  const t = useTheme();
  const holding = voice.phase === 'holding' || voice.phase === 'starting';
  const scale = useSharedValue(1);
  useEffect(() => {
    scale.set(withSpring(voice.phase === 'holding' ? 1.45 : 1, { damping: 14, stiffness: 220 }));
  }, [voice.phase, scale]);
  // Locking swaps this button for Send mid-drag, so the gesture never finalizes and the drag
  // offset stayed behind: the mic came back floating over the chat. Start from rest each time
  // it appears, and whenever the recorder goes idle.
  useEffect(() => {
    if (voice.phase !== 'idle') return;
    dx.set(0);
    dy.set(0);
  }, [voice.phase, dx, dy]);

  const { dispatch, elapsedSinceStart } = voice;

  const gesture = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .minDistance(0)
        .shouldCancelWhenOutside(false)
        .onBegin(() => {
          dx.set(0);
          dy.set(0);
          dispatch({ type: 'press' });
        })
        .onUpdate((e) => {
          dx.set(Math.min(0, e.translationX));
          dy.set(Math.min(0, e.translationY));
          dispatch({ type: 'move', dx: e.translationX, dy: e.translationY });
        })
        .onFinalize(() => {
          dispatch({ type: 'release', elapsedMs: elapsedSinceStart() });
          dx.set(withTiming(0, { duration: 150 }));
          dy.set(withTiming(0, { duration: 150 }));
        }),
    [dx, dy, dispatch, elapsedSinceStart],
  );

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: Math.max(dx.get(), CANCEL_DX) },
      { translateY: Math.max(dy.get(), LOCK_DY) },
      { scale: scale.get() },
    ],
  }));

  if (screenReader) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Grabar nota de voz"
        accessibilityHint="Empieza a grabar. Luego podrás detener, escuchar y enviar."
        onPress={() => voice.dispatch({ type: 'pressA11y' })}
        style={[styles.round, { backgroundColor: t.colors.primary }]}
      >
        <Icon name="mic" size={22} color={t.colors.onPrimary} />
      </Pressable>
    );
  }
  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        accessible
        accessibilityRole="button"
        accessibilityLabel="Nota de voz"
        accessibilityHint="Mantén pulsado para grabar y suelta para enviar"
        style={[
          styles.round,
          { backgroundColor: holding ? t.colors.danger : t.colors.primary },
          style,
        ]}
      >
        <Icon name="mic" size={22} color={t.colors.onPrimary} />
      </Animated.View>
    </GestureDetector>
  );
}

/** Lock pill above the mic while holding: slide up to it to keep recording hands-free. */
export function VoiceLockHint({
  dy,
  bottom,
}: {
  dy: ReturnType<typeof useSharedValue<number>>;
  /** Composer height: the pill floats just above it. */
  bottom: number;
}) {
  const t = useTheme();
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.max(dy.get(), LOCK_DY) * 0.4 }],
  }));
  const arrow = useAnimatedStyle(() => ({
    opacity: interpolate(dy.get(), [LOCK_DY, 0], [0, 1]),
  }));
  return (
    <Animated.View
      entering={FadeIn.duration(160)}
      exiting={FadeOut.duration(120)}
      pointerEvents="none"
      style={[styles.lockWrap, { bottom: bottom + spacing.sm }, style]}
    >
      <View style={[styles.lockPill, { backgroundColor: t.colors.elevated }, t.shadows.md]}>
        <Icon name="lock-closed" size={18} color={t.colors.muted} />
        <Animated.View style={arrow}>
          <Icon name="chevron-up" size={16} color={t.colors.subtle} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

/** Replaces the text field while holding: dot, timer and "slide to cancel". */
export function VoiceHoldPanel({
  voice,
  dx,
}: {
  voice: VoiceRecorderApi;
  dx: ReturnType<typeof useSharedValue<number>>;
}) {
  const t = useTheme();
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateX: Math.max(dx.get(), CANCEL_DX) * 0.6 }],
    opacity: interpolate(dx.get(), [CANCEL_DX, 0], [0.15, 1]),
  }));
  return (
    <Animated.View entering={FadeIn.duration(120)} style={styles.panel}>
      <RecDot />
      <Timer ms={voice.elapsedMs} />
      <Animated.View style={[styles.slide, slide]}>
        <Icon name="chevron-back" size={16} color={t.colors.muted} />
        <Text style={[styles.slideText, { color: t.colors.muted }]}>Desliza para cancelar</Text>
      </Animated.View>
    </Animated.View>
  );
}

/** Hands-free recording: discard, live waveform, stop to review. Send is the right button. */
export function VoiceLockedPanel({ voice }: { voice: VoiceRecorderApi }) {
  const t = useTheme();
  const levels = voice.levels.slice(-LIVE_BARS);
  const bars = Array.from(
    { length: LIVE_BARS },
    (_, i) => levels[i - (LIVE_BARS - levels.length)] ?? 0,
  );
  return (
    <Animated.View entering={FadeIn.duration(120)} style={styles.panel}>
      <Pressable
        onPress={() => voice.dispatch({ type: 'discard' })}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel="Descartar la grabación"
        style={styles.iconBtn}
      >
        <Icon name="trash-outline" size={22} color={t.colors.danger} />
      </Pressable>
      <RecDot />
      <Timer ms={voice.elapsedMs} />
      <View
        style={styles.liveBars}
        accessible={false}
        importantForAccessibility="no-hide-descendants"
      >
        {bars.map((h, i) => (
          <View
            key={i}
            style={[
              styles.liveBar,
              { height: 3 + (h / 100) * 20, backgroundColor: withAlpha(t.colors.primary, 0.85) },
            ]}
          />
        ))}
      </View>
      <Pressable
        onPress={() => {
          haptics.tap();
          voice.dispatch({ type: 'stop' });
        }}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel="Detener y escuchar antes de enviar"
        style={[styles.stop, { borderColor: t.colors.danger }]}
      >
        <View style={[styles.stopSquare, { backgroundColor: t.colors.danger }]} />
      </Pressable>
    </Animated.View>
  );
}

/** After stopping: listen to the draft, discard it or send it with the right button. */
export function VoiceReviewPanel({ voice }: { voice: VoiceRecorderApi }) {
  const t = useTheme();
  const note = voice.review;
  const id = note ? `draft:${note.uri}` : 'draft:none';
  const snap = useVoiceSnapshot(id);
  const bars = useMemo(() => displayWaveform(note?.waveform, 26), [note?.waveform]);
  const total = snap.durationMs || note?.durationMs || 0;
  const progress = total > 0 ? Math.min(1, snap.positionMs / total) : 0;
  const busy = voice.phase === 'sending';
  return (
    <Animated.View entering={FadeIn.duration(120)} style={styles.panel}>
      <Pressable
        onPress={() => {
          forgetVoice(id);
          voice.dispatch({ type: 'discard' });
        }}
        disabled={busy}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel="Descartar la nota de voz"
        style={[styles.iconBtn, busy && styles.dimmed]}
      >
        <Icon name="trash-outline" size={22} color={t.colors.danger} />
      </Pressable>
      <View style={[styles.reviewBox, { backgroundColor: t.colors.surfaceAlt }]}>
        {note ? (
          <Pressable
            onPress={() =>
              toggleVoice({ id, resolve: async () => note.uri, durationMs: note.durationMs })
            }
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={snap.playing ? 'Pausar' : 'Escuchar antes de enviar'}
            style={styles.miniPlay}
          >
            <Icon name={snap.playing ? 'pause' : 'play'} size={20} color={t.colors.primary} />
          </Pressable>
        ) : (
          <ActivityIndicator color={t.colors.primary} style={styles.miniPlay} />
        )}
        <View style={styles.reviewBars}>
          {bars.map((h, i) => (
            <View
              key={i}
              style={[
                styles.liveBar,
                {
                  height: 3 + (h / 100) * 18,
                  backgroundColor:
                    (i + 0.5) / bars.length <= progress
                      ? t.colors.primary
                      : withAlpha(t.colors.text, 0.25),
                },
              ]}
            />
          ))}
        </View>
        <Text style={[styles.reviewTime, { color: t.colors.muted }]}>
          {formatVoiceDuration(snap.positionMs > 0 ? snap.positionMs : total)}
        </Text>
      </View>
    </Animated.View>
  );
}

/** Short tip above the composer ("Mantén pulsado para grabar…"). */
export function VoiceHint({ text, bottom }: { text: string; bottom: number }) {
  const t = useTheme();
  return (
    <Animated.View
      entering={FadeIn.duration(150)}
      exiting={FadeOut.duration(200)}
      pointerEvents="none"
      style={[styles.hintWrap, { bottom: bottom + spacing.sm }]}
      accessibilityLiveRegion="polite"
    >
      <View style={[styles.hint, { backgroundColor: t.colors.text }]}>
        <Text style={[styles.hintText, { color: t.colors.background }]}>{text}</Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  round: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panel: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.xs,
  },
  recDot: { width: 10, height: 10, borderRadius: 5 },
  timer: {
    fontSize: 16,
    fontFamily: fontFamily.medium,
    fontVariant: ['tabular-nums'],
    minWidth: 40,
  },
  slide: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  slideText: { fontSize: 15, fontFamily: fontFamily.medium },
  iconBtn: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  liveBars: {
    flex: 1,
    height: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  liveBar: { width: 3, borderRadius: 2 },
  stop: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stopSquare: { width: 12, height: 12, borderRadius: 2 },
  reviewBox: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingRight: spacing.md,
  },
  miniPlay: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  reviewBars: {
    flex: 1,
    height: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewTime: { fontSize: 13, fontFamily: fontFamily.medium, fontVariant: ['tabular-nums'] },
  dimmed: { opacity: 0.5 },
  lockWrap: { position: 'absolute', right: spacing.sm + 2 },
  lockPill: {
    width: 40,
    paddingVertical: 10,
    borderRadius: 20,
    alignItems: 'center',
    gap: 2,
  },
  hintWrap: {
    position: 'absolute',
    right: spacing.sm,
    left: spacing.sm,
    alignItems: 'flex-end',
  },
  hint: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: 12 },
  hintText: { fontSize: 14, fontFamily: fontFamily.medium },
});
