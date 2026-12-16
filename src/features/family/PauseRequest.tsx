// Family mode (D37): what the pause screen shows a restricted minor. Guardians decide.
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { toUserMessage } from '@/lib/errors';
import { Button, ErrorText, Segmented, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

import { fetchPauseRequests, pauseRequestsKey, requestFamilyPause } from './api';
import {
  minutesLabel,
  PAUSE_REQUEST_OPTIONS,
  pauseRequestedText,
  type PauseMinutes,
} from './rules';

export function FamilyPauseRequest({
  circleId,
  onOtherCircles,
}: {
  circleId: string;
  /** The minor can still pause other (normal) circles. */
  onOtherCircles?: () => void;
}) {
  const t = useTheme();
  const [minutes, setMinutes] = useState<PauseMinutes>(60);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<number | null>(null);
  const requests = useQuery({
    queryKey: pauseRequestsKey,
    queryFn: fetchPauseRequests,
    refetchInterval: 30_000,
  });
  const last = requests.data?.find((r) => r.circle_id === circleId) ?? null;
  const waiting = last?.status === 'pending';

  async function onSend() {
    setBusy(true);
    setError(null);
    try {
      await requestFamilyPause(circleId, minutes);
      haptics.success();
      setSent(minutes);
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.flex, { backgroundColor: t.colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.head}>
          <Text variant="title" accessibilityRole="header">
            Tus tutores deciden las pausas
          </Text>
          <Text tone="muted">
            Pídeles una pausa. Les llega tu solicitud y la aprueban o la rechazan.
          </Text>
        </View>
        <Segmented
          label="Duración de la pausa"
          value={String(minutes)}
          onChange={(v) => setMinutes(Number(v) as PauseMinutes)}
          options={PAUSE_REQUEST_OPTIONS.map((o) => ({ value: String(o.minutes), label: o.label }))}
        />
        <ErrorText>{error}</ErrorText>
        {sent ? (
          <View accessibilityLiveRegion="polite">
            <Text tone="ok">{pauseRequestedText(sent)}</Text>
          </View>
        ) : last ? (
          <Text variant="caption" tone="muted">
            {waiting
              ? `Esperando respuesta a tu pausa de ${minutesLabel(last.minutes)}.`
              : last.status === 'approved'
                ? `Aprobaron tu última pausa de ${minutesLabel(last.minutes)}.`
                : `No aprobaron tu última pausa de ${minutesLabel(last.minutes)}.`}
          </Text>
        ) : null}
        <Button
          label="Pedir pausa"
          icon="hand-left-outline"
          pill
          loading={busy}
          disabled={waiting || sent != null}
          onPress={() => void onSend()}
        />
        {onOtherCircles ? (
          <Button label="Pausar otros círculos" variant="ghost" onPress={onOtherCircles} />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: spacing.md, gap: spacing.md },
  head: { gap: spacing.xs },
});
