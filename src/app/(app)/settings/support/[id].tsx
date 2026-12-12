import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { fetchMyTicket, replyToTicket, resolveMyTicket, supportKeys } from '@/features/support/api';
import {
  categoryLabel,
  responsePromise,
  STATUS_LABEL,
  supportErrorMessage,
} from '@/features/support/model';
import { TicketProgress } from '@/features/support/Progress';
import { Composer, Thread } from '@/features/support/Thread';
import { toUserMessage } from '@/lib/errors';
import { Badge, Button, ErrorState, ErrorText, Icon, Loading, Screen, Text } from '@/ui/components';
import { Tile } from '@/ui/depth';
import { haptics } from '@/ui/haptics';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

/** One of the person's tickets: the conversation with the team and a reply box. */
export default function MyTicket() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const th = useTheme();
  const queryClient = useQueryClient();
  const ticket = useQuery({ queryKey: supportKeys.ticket(id), queryFn: () => fetchMyTicket(id) });
  const [error, setError] = useState<string | null>(null);
  const [resolving, setResolving] = useState(false);

  if (ticket.isPending) return <Loading />;
  if (ticket.error && !ticket.data)
    return (
      <Screen>
        <ErrorState error={ticket.error} onRetry={() => ticket.refetch()} />
      </Screen>
    );

  const { ticket: t, messages } = ticket.data;
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: supportKeys.ticket(id) }),
      queryClient.invalidateQueries({ queryKey: supportKeys.mine }),
    ]);
  const active = t.status === 'open' || t.status === 'waiting';

  async function reply(body: string) {
    try {
      await replyToTicket(id, body);
      haptics.success();
      await refresh();
    } catch (e) {
      throw new Error(supportErrorMessage(e) ?? toUserMessage(e));
    }
  }

  async function resolve() {
    setResolving(true);
    setError(null);
    try {
      await resolveMyTicket(id);
      haptics.success();
      await refresh();
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setResolving(false);
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: `Consulta #${t.number}` }} />
      <Tile flat style={styles.summary}>
        <View style={styles.head}>
          <Badge
            label={STATUS_LABEL[t.status]}
            tone={t.status === 'waiting' ? 'primary' : t.status === 'open' ? 'neutral' : 'ok'}
          />
          <Text variant="caption" tone="muted" style={styles.category} numberOfLines={1}>
            {categoryLabel(t.category)}
          </Text>
        </View>
        <TicketProgress status={t.status} />
        {t.status === 'open' && !t.first_response_at ? (
          <View style={styles.promise}>
            <Icon name="time-outline" size={16} color={th.colors.muted} />
            <Text variant="caption" tone="muted">
              {`${responsePromise(t.category)}.`}
            </Text>
          </View>
        ) : null}
      </Tile>

      <Thread messages={messages} me="user" />

      {t.status === 'closed' ? (
        <Text tone="muted" align="center" style={styles.closed}>
          Consulta cerrada. Si necesitas algo más, abre una nueva.
        </Text>
      ) : (
        <Composer placeholder="Escribe tu respuesta" onSend={reply} />
      )}
      {active && messages.some((m) => m.author === 'staff') ? (
        <Button
          label="Ya está resuelto"
          icon="checkmark-done-outline"
          variant="ghost"
          loading={resolving}
          onPress={() => void resolve()}
        />
      ) : null}
      {error ? <ErrorText>{error}</ErrorText> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { padding: spacing.md, gap: spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  category: { flex: 1 },
  promise: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs + 2 },
  closed: { marginTop: spacing.lg },
});
