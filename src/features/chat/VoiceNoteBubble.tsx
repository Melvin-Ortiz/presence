import { StyleSheet, View } from 'react-native';

import { Icon, Text } from '@/ui/components';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import { formatVoiceDuration } from './voice';

/**
 * A voice note in an app build that cannot play them yet: says what it is and how long, so
 * the bubble is never empty. Builds with the audio module replace this with the player.
 */
export function VoiceNoteBubble({
  durationMs,
  mine,
  meta,
}: {
  durationMs: number | undefined;
  mine: boolean;
  meta: React.ReactNode;
}) {
  const t = useTheme();
  const color = mine ? t.colors.onBubbleMine : t.colors.text;
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View style={[styles.icon, { backgroundColor: t.colors.primary }]}>
          <Icon name="mic" size={18} color="#FFFFFF" />
        </View>
        <View style={styles.flex}>
          <Text variant="bodyStrong" color={color}>
            {durationMs ? `Nota de voz · ${formatVoiceDuration(durationMs)}` : 'Nota de voz'}
          </Text>
          <Text variant="caption" color={mine ? t.colors.bubbleMineMeta : t.colors.muted}>
            Actualiza Presence para oírla.
          </Text>
        </View>
      </View>
      {meta}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 2, minWidth: 220 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
});
