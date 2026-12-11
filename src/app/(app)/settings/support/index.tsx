import { useQuery } from '@tanstack/react-query';
import { Stack, router } from 'expo-router';
import { View } from 'react-native';

import { RowDivider, SettingsCard } from '@/features/settings/components';
import { fetchMyTickets, supportKeys } from '@/features/support/api';
import { categoryLabel, needsMyAttention, STATUS_LABEL } from '@/features/support/model';
import { Badge, Button, EmptyState, ErrorState, ListRow, Screen, Skeleton } from '@/ui/components';

const day = (iso: string) =>
  new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'short' });

/** The person's support tickets, newest activity first. */
export default function MyTickets() {
  const tickets = useQuery({ queryKey: supportKeys.mine, queryFn: fetchMyTickets });

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Mis consultas' }} />
      {tickets.isPending ? (
        <Skeleton width="100%" height={180} rounded={16} />
      ) : tickets.error && !tickets.data ? (
        <ErrorState error={tickets.error} onRetry={() => tickets.refetch()} />
      ) : tickets.data.length === 0 ? (
        <EmptyState
          illustration="emptyTickets"
          title="Sin consultas"
          body="Si algo falla, escríbenos."
          action={
            <Button
              label="Escribir a soporte"
              icon="create-outline"
              pill
              onPress={() => router.push('/settings/report')}
            />
          }
        />
      ) : (
        <SettingsCard>
          {tickets.data.map((t, i) => (
            <View key={t.id}>
              {i === 0 ? null : <RowDivider />}
              <ListRow
                title={`#${t.number} · ${t.subject}`}
                subtitle={`${categoryLabel(t.category)} · ${day(t.last_activity_at)}`}
                right={
                  <Badge
                    label={STATUS_LABEL[t.status]}
                    tone={
                      needsMyAttention(t)
                        ? 'primary'
                        : t.status === 'open'
                          ? 'neutral'
                          : t.status === 'resolved'
                            ? 'ok'
                            : 'neutral'
                    }
                  />
                }
                onPress={() =>
                  router.push({ pathname: '/settings/support/[id]', params: { id: t.id } })
                }
              />
            </View>
          ))}
        </SettingsCard>
      )}
    </Screen>
  );
}
