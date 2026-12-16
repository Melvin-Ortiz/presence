// Family mode (D37): pause requests. Guardians approve or reject; the minor sees their own.
import { useQuery } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import {
  decideFamilyPause,
  fetchPauseRequests,
  pauseRequestsKey,
  type PauseRequest,
} from '@/features/family/api';
import { minutesLabel } from '@/features/family/rules';
import { RowDivider, SettingsCard } from '@/features/settings/components';
import { toUserMessage } from '@/lib/errors';
import { Button, EmptyState, ErrorState, ErrorText, Screen, Skeleton, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { spacing } from '@/ui/theme';

const STATUS: Record<PauseRequest['status'], string> = {
  pending: 'Esperando respuesta',
  approved: 'Aprobada',
  rejected: 'No aprobada',
};

function when(iso: string): string {
  return new Date(iso).toLocaleString('es', {
    weekday: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function FamilyRequests() {
  const me = useUserId();
  const requests = useQuery({
    queryKey: pauseRequestsKey,
    queryFn: fetchPauseRequests,
    refetchInterval: 30_000,
  });
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function decide(r: PauseRequest, approve: boolean) {
    setBusy(r.id + approve);
    setError(null);
    try {
      await decideFamilyPause(r.id, approve);
      haptics.success();
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(null);
    }
  }

  const list = requests.data ?? [];
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Solicitudes de pausa' }} />
      <ErrorText>{error}</ErrorText>
      {requests.isPending ? (
        <Skeleton width="100%" height={140} rounded={24} />
      ) : requests.error ? (
        <ErrorState error={requests.error} onRetry={() => void requests.refetch()} />
      ) : list.length === 0 ? (
        <EmptyState
          illustration="emptyGroupPeople"
          title="Sin solicitudes"
          body="Aquí verás cuando un menor de tu familia pida pausar su ubicación."
        />
      ) : (
        <SettingsCard>
          {list.map((r, i) => {
            const mine = r.child_id === me;
            const name = mine ? 'Tú' : (r.child?.display_name?.split(' ')[0] ?? 'Tu familiar');
            const pending = r.status === 'pending';
            return (
              <View key={r.id}>
                {i > 0 ? <RowDivider /> : null}
                <View style={styles.row}>
                  <Text variant="bodyStrong">
                    {mine
                      ? `Pediste una pausa de ${minutesLabel(r.minutes)}`
                      : `${name} pide pausar su ubicación ${minutesLabel(r.minutes)}`}
                  </Text>
                  <Text variant="caption" tone="muted">
                    {`${when(r.created_at)} · ${STATUS[r.status]}`}
                  </Text>
                  {pending && !mine ? (
                    <View style={styles.actions}>
                      <View style={styles.flex}>
                        <Button
                          label="Aprobar"
                          size="md"
                          pill
                          loading={busy === r.id + true}
                          disabled={busy != null}
                          onPress={() => void decide(r, true)}
                        />
                      </View>
                      <View style={styles.flex}>
                        <Button
                          label="Rechazar"
                          variant="secondary"
                          size="md"
                          pill
                          loading={busy === r.id + false}
                          disabled={busy != null}
                          onPress={() => void decide(r, false)}
                        />
                      </View>
                    </View>
                  ) : null}
                </View>
              </View>
            );
          })}
        </SettingsCard>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { gap: 4, paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 4 },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  flex: { flex: 1 },
});
