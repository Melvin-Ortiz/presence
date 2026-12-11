import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect, Stack, router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import {
  amIModerator,
  decideAppeal,
  fetchAppeals,
  fetchQueue,
  modKeys,
  type AppealItem,
} from '@/features/moderation/api';
import { actionLabel, QUEUE_TABS, reasonLabel, type QueueTab } from '@/features/moderation/model';
import { PriorityTag } from '@/features/moderation/ui';
import { RowDivider, SettingsCard } from '@/features/settings/components';
import { toUserMessage } from '@/lib/errors';
import {
  Button,
  EmptyState,
  ErrorState,
  ErrorText,
  ListRow,
  Loading,
  Screen,
  Segmented,
  Skeleton,
  Text,
} from '@/ui/components';
import { spacing } from '@/ui/theme';

const day = (iso: string) =>
  new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'short' });

/** Moderation queue. Only moderators get here; the database checks it on every call. */
export default function ModerationQueue() {
  const moderator = useQuery({ queryKey: modKeys.isModerator, queryFn: amIModerator });
  const [tab, setTab] = useState<QueueTab>('new');

  if (moderator.isPending) return <Loading />;
  if (!moderator.data) return <Redirect href="/settings" />;

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Moderación' }} />
      <Segmented label="Cola" value={tab} onChange={setTab} options={QUEUE_TABS} />
      {tab === 'appeals' ? <Appeals /> : <Queue state={tab} />}
    </Screen>
  );
}

function Queue({ state }: { state: Exclude<QueueTab, 'appeals'> }) {
  const queue = useQuery({ queryKey: modKeys.queue(state), queryFn: () => fetchQueue(state) });
  if (queue.isPending) return <Skeleton width="100%" height={180} rounded={16} />;
  if (queue.error && !queue.data)
    return <ErrorState error={queue.error} onRetry={() => queue.refetch()} />;
  if (queue.data.length === 0)
    return (
      <EmptyState
        illustration="emptyModeration"
        title="Nada por aquí"
        body="La cola está al día."
      />
    );
  return (
    <SettingsCard>
      {queue.data.map((r, i) => (
        <View key={r.id}>
          {i === 0 ? null : <RowDivider />}
          <ListRow
            title={`${reasonLabel(r.reason)} · ${r.circle_name ? `Círculo «${r.circle_name}»` : r.target_name}`}
            subtitle={[
              day(r.created_at),
              r.open_reports > 1 ? `${r.open_reports} personas` : null,
              r.circle_id ? `Creado por ${r.target_name}` : r.has_evidence ? 'Con mensajes' : null,
            ]
              .filter(Boolean)
              .join(' · ')}
            right={<PriorityTag priority={r.priority} />}
            onPress={() => router.push({ pathname: '/admin/report/[id]', params: { id: r.id } })}
          />
        </View>
      ))}
    </SettingsCard>
  );
}

function Appeals() {
  const appeals = useQuery({ queryKey: modKeys.appeals, queryFn: fetchAppeals });
  if (appeals.isPending) return <Skeleton width="100%" height={180} rounded={16} />;
  if (appeals.error && !appeals.data)
    return <ErrorState error={appeals.error} onRetry={() => appeals.refetch()} />;
  if (appeals.data.length === 0)
    return (
      <EmptyState
        illustration="emptyModeration"
        title="Sin apelaciones"
        body="Nadie espera respuesta."
      />
    );
  return (
    <>
      {appeals.data.map((a) => (
        <AppealCard key={a.id} appeal={a} />
      ))}
    </>
  );
}

function AppealCard({ appeal }: { appeal: AppealItem }) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function decide(overturn: boolean) {
    Alert.alert(
      overturn ? '¿Retirar la medida?' : '¿Mantener la medida?',
      overturn ? 'Se levanta la restricción.' : 'La persona verá que se mantiene.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: overturn ? 'Retirar' : 'Mantener',
          onPress: async () => {
            setBusy(true);
            setError(null);
            try {
              await decideAppeal(appeal.id, overturn);
              await queryClient.invalidateQueries({ queryKey: modKeys.appeals });
            } catch (e) {
              setError(toUserMessage(e));
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  }

  return (
    <SettingsCard>
      <View style={styles.appeal}>
        <Text variant="bodyStrong" numberOfLines={1}>
          {`${appeal.user_name} · ${actionLabel(appeal.action)}`}
        </Text>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {`Norma: ${reasonLabel(appeal.rule)} · ${day(appeal.created_at)}`}
        </Text>
        <Text tone="muted">{appeal.note_to_user}</Text>
        <Text>{appeal.body}</Text>
        <ErrorText>{error}</ErrorText>
        <View style={styles.buttons}>
          <View style={styles.flex}>
            <Button
              label="Mantener"
              variant="secondary"
              disabled={busy}
              onPress={() => decide(false)}
            />
          </View>
          <View style={styles.flex}>
            <Button label="Retirar" loading={busy} onPress={() => decide(true)} />
          </View>
        </View>
      </View>
    </SettingsCard>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  appeal: { padding: spacing.md, gap: spacing.xs },
  buttons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
});
