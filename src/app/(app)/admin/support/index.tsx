import { useQuery } from '@tanstack/react-query';
import { Redirect, Stack, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { amIModerator, modKeys } from '@/features/moderation/api';
import { RowDivider, SettingsCard } from '@/features/settings/components';
import { fetchQueue, fetchSupportStats, supportKeys } from '@/features/support/api';
import { categoryLabel, SLA_LABEL, type SlaState } from '@/features/support/model';
import {
  Badge,
  EmptyState,
  ErrorState,
  ListRow,
  Loading,
  Screen,
  Segmented,
  Skeleton,
  Text,
} from '@/ui/components';
import { Tile } from '@/ui/depth';
import { spacing } from '@/ui/theme';

type Tab = 'active' | 'open' | 'done';
const TABS: { value: Tab; label: string }[] = [
  { value: 'active', label: 'Activas' },
  { value: 'open', label: 'Sin respuesta' },
  { value: 'done', label: 'Terminadas' },
];

const SLA_TONE: Record<SlaState, 'ok' | 'warn' | 'danger' | 'neutral'> = {
  ok: 'ok',
  soon: 'warn',
  breached: 'danger',
  done: 'neutral',
};

const day = (iso: string) =>
  new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'short' });

/** Support inbox for the team. The database checks the role on every call. */
export default function SupportQueue() {
  const staff = useQuery({ queryKey: modKeys.isModerator, queryFn: amIModerator });
  const [tab, setTab] = useState<Tab>('active');

  if (staff.isPending) return <Loading />;
  if (!staff.data) return <Redirect href="/settings" />;

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Soporte' }} />
      <Stats />
      <Segmented label="Bandeja" value={tab} onChange={setTab} options={TABS} />
      <Queue state={tab} />
    </Screen>
  );
}

function Stats() {
  const stats = useQuery({ queryKey: supportKeys.stats, queryFn: fetchSupportStats });
  if (!stats.data) return null;
  const s = stats.data;
  const hours = (h: number | null) => (h == null ? '—' : `${Math.round(h)} h`);
  const items = [
    { label: 'Abiertas', value: String(s.open) },
    { label: 'Vencidas', value: String(s.breached) },
    { label: '1ª respuesta', value: hours(s.median_first_response_h) },
    {
      label: 'En plazo',
      value:
        s.first_response_within_sla == null ? '—' : `${Math.round(s.first_response_within_sla)}%`,
    },
  ];
  return (
    <View style={styles.stats}>
      {items.map((i) => (
        <Tile key={i.label} style={styles.stat}>
          <Text variant="title">{i.value}</Text>
          <Text variant="caption" tone="muted" numberOfLines={1}>
            {i.label}
          </Text>
        </Tile>
      ))}
    </View>
  );
}

function Queue({ state }: { state: Tab }) {
  const queue = useQuery({ queryKey: supportKeys.queue(state), queryFn: () => fetchQueue(state) });
  if (queue.isPending) return <Skeleton width="100%" height={180} rounded={16} />;
  if (queue.error && !queue.data)
    return <ErrorState error={queue.error} onRetry={() => queue.refetch()} />;
  if (queue.data.length === 0)
    return (
      <EmptyState illustration="emptySupportInbox" title="Bandeja vacía" body="Todo respondido." />
    );
  return (
    <SettingsCard>
      {queue.data.map((t, i) => (
        <View key={t.id}>
          {i === 0 ? null : <RowDivider />}
          <ListRow
            title={`#${t.number} · ${t.subject}`}
            subtitle={[
              categoryLabel(t.category),
              t.name,
              day(t.last_activity_at),
              t.last_author === 'user' && t.messages > 1 ? 'Respondió' : null,
            ]
              .filter(Boolean)
              .join(' · ')}
            right={<Badge label={SLA_LABEL[t.sla]} tone={SLA_TONE[t.sla]} />}
            onPress={() => router.push({ pathname: '/admin/support/[id]', params: { id: t.id } })}
          />
        </View>
      ))}
    </SettingsCard>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: spacing.sm },
  stat: { flex: 1, padding: spacing.sm, alignItems: 'center', gap: 2 },
});
