import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from 'react-native';

import { withAlpha } from '@/ui/color';
import { Icon, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { fontFamily, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import { chatKeys, chatMediaUrl, SIGNED_URL_TTL_S } from './api';
import { displayWaveform, formatVoiceDuration, spokenVoiceDuration } from './voice';
import {
  cycleVoiceRate,
  seekVoice,
  toggleVoice,
  useVoiceHeard,
  useVoiceRate,
  useVoiceSnapshot,
  type VoiceTrack,
} from './voice-player';

const BARS = 30;

/** Signed-URL resolver shared by the bubble and the autoplay queue. */
export function useVoiceTrack() {
  const queryClient = useQueryClient();
  return useCallback(
    (id: string, path: string, durationMs?: number): VoiceTrack => ({
      id,
      durationMs,
      resolve: () =>
        queryClient.fetchQuery({
          queryKey: chatKeys.media(path),
          queryFn: () => chatMediaUrl(path),
          staleTime: (SIGNED_URL_TTL_S - 300) * 1000,
        }),
    }),
    [queryClient],
  );
}

export function rateLabel(rate: number): string {
  return `${String(rate).replace('.', ',')}×`;
}

/**
 * A voice note: play/pause, a waveform that shows progress and can be dragged to jump, the
 * time (total, or elapsed while it plays) and the speed. Incoming notes show a dot until heard.
 */
export function VoiceNoteBubble({
  id,
  path,
  durationMs,
  waveform,
  mine,
  senderLabel,
  meta,
  onMore,
}: {
  id: string;
  path: string | undefined;
  durationMs: number | undefined;
  waveform: readonly unknown[] | undefined;
  mine: boolean;
  /** "ti" or the sender's name, for screen readers. */
  senderLabel: string;
  meta: React.ReactNode;
  onMore: () => void;
}) {
  const t = useTheme();
  const snap = useVoiceSnapshot(id);
  const rate = useVoiceRate();
  const heard = useVoiceHeard(id);
  const makeTrack = useVoiceTrack();
  const bars = useMemo(() => displayWaveform(waveform, BARS), [waveform]);
  const width = useRef(0);
  const left = useRef(0);
  const [scrubbing, setScrubbing] = useState<number | null>(null);

  const total = snap.durationMs || durationMs || 0;
  const position = scrubbing !== null ? scrubbing * total : snap.positionMs;
  const progress = total > 0 ? Math.min(1, Math.max(0, position / total)) : 0;
  const started = snap.active || snap.positionMs > 0;
  const fg = mine ? t.colors.onBubbleMine : t.colors.text;
  const accent = t.colors.primary;
  const dim = withAlpha(mine ? t.colors.onBubbleMine : t.colors.text, 0.25);
  const sub = mine ? t.colors.bubbleMineMeta : t.colors.muted;

  const onToggle = () => {
    if (!path) return;
    haptics.tap();
    toggleVoice(makeTrack(id, path, durationMs));
  };

  // Measured from the waveform's left edge on screen (found on the first touch): locationX
  // during a move is relative to whatever is under the finger, which made a held drag jump.
  const fractionAt = (e: GestureResponderEvent) =>
    width.current > 0
      ? Math.min(1, Math.max(0, (e.nativeEvent.pageX - left.current) / width.current))
      : 0;

  const step = (deltaMs: number) => {
    if (total <= 0) return;
    seekVoice(id, (position + deltaMs) / total, total);
  };

  const timeText = formatVoiceDuration(started && snap.positionMs > 0 ? position : total);

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Pressable
          onPress={onToggle}
          disabled={!path}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={
            snap.failed
              ? 'Reintentar la nota de voz'
              : snap.playing
                ? 'Pausar la nota de voz'
                : `Reproducir nota de voz de ${senderLabel}, ${spokenVoiceDuration(total)}`
          }
          accessibilityActions={[{ name: 'longpress', label: 'Más opciones' }]}
          onAccessibilityAction={(e) => e.nativeEvent.actionName === 'longpress' && onMore()}
          style={({ pressed }) => [
            styles.play,
            { backgroundColor: accent },
            pressed && styles.pressed,
          ]}
        >
          {snap.loading ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <View style={!snap.playing && !snap.failed ? styles.playNudge : undefined}>
              <Icon
                name={snap.failed ? 'refresh' : snap.playing ? 'pause' : 'play'}
                size={snap.failed ? 20 : 22}
                color="#FFFFFF"
              />
            </View>
          )}
        </Pressable>
        <View style={styles.flex}>
          <View
            style={styles.wave}
            onLayout={(e: LayoutChangeEvent) => (width.current = e.nativeEvent.layout.width)}
            onStartShouldSetResponder={() => total > 0}
            onMoveShouldSetResponder={() => total > 0}
            onResponderTerminationRequest={() => false}
            onResponderGrant={(e) => {
              // The wave itself is the target here (its children ignore touches).
              const x = e.nativeEvent.locationX;
              left.current = e.nativeEvent.pageX - x;
              setScrubbing(width.current > 0 ? Math.min(1, Math.max(0, x / width.current)) : 0);
            }}
            onResponderMove={(e) => setScrubbing(fractionAt(e))}
            onResponderRelease={(e) => {
              seekVoice(id, fractionAt(e), total);
              setScrubbing(null);
            }}
            onResponderTerminate={() => setScrubbing(null)}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel="Posición de la nota de voz"
            accessibilityValue={{
              text: `${formatVoiceDuration(position)} de ${formatVoiceDuration(total)}`,
            }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(e) =>
              step(e.nativeEvent.actionName === 'increment' ? 5000 : -5000)
            }
          >
            {bars.map((h, i) => (
              <View
                key={i}
                pointerEvents="none"
                style={[
                  styles.bar,
                  {
                    height: 4 + (h / 100) * 22,
                    backgroundColor: (i + 0.5) / BARS <= progress ? accent : dim,
                  },
                ]}
              />
            ))}
            <View
              pointerEvents="none"
              style={[
                styles.thumb,
                {
                  left: `${progress * 100}%`,
                  backgroundColor: accent,
                  borderColor: mine ? t.colors.bubbleMine : t.colors.bubbleTheirs,
                },
              ]}
            />
          </View>
          <View style={styles.under}>
            <View style={styles.timeRow}>
              <Text style={[styles.time, { color: sub }]}>{timeText}</Text>
              {!mine && !heard ? (
                <View
                  style={[styles.dot, { backgroundColor: accent }]}
                  accessibilityLabel="Sin escuchar"
                />
              ) : null}
              {started && !snap.failed ? (
                <Pressable
                  onPress={() => {
                    haptics.tap();
                    cycleVoiceRate();
                  }}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Velocidad ${rateLabel(rate)}. Toca para cambiarla`}
                  style={[styles.rate, { backgroundColor: withAlpha(fg, 0.12) }]}
                >
                  <Text style={[styles.rateText, { color: fg }]}>{rateLabel(rate)}</Text>
                </Pressable>
              ) : null}
            </View>
            {meta}
          </View>
          {snap.failed ? (
            <Text style={[styles.time, { color: t.colors.danger }]}>
              No se pudo cargar. Toca para reintentar.
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { minWidth: 236, paddingTop: 2 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  play: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playNudge: { marginLeft: 3 },
  pressed: { opacity: 0.8 },
  flex: { flex: 1 },
  wave: {
    height: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  bar: { width: 3, borderRadius: 2 },
  thumb: {
    position: 'absolute',
    top: 8,
    width: 14,
    height: 14,
    marginLeft: -7,
    borderRadius: 7,
    borderWidth: 2,
  },
  under: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  time: { fontSize: 12, fontFamily: fontFamily.medium, fontVariant: ['tabular-nums'] },
  dot: { width: 7, height: 7, borderRadius: 4 },
  rate: { paddingHorizontal: 7, paddingVertical: 1, borderRadius: 999 },
  rateText: { fontSize: 11, fontFamily: fontFamily.semibold },
});
