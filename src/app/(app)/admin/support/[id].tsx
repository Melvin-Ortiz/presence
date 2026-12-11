import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Chips } from '@/features/moderation/ui';
import { RowDivider, SettingsCard, SettingsSection } from '@/features/settings/components';
import {
  fetchStaffTicket,
  replyToTicket,
  supportKeys,
  updateTicket,
  type StaffTicket,
} from '@/features/support/api';
import {
  categoryLabel,
  PRIORITY_LABEL,
  SLA_LABEL,
  STATUS_LABEL,
  type TicketPriority,
  type TicketStatus,
} from '@/features/support/model';
import { Composer, Thread } from '@/features/support/Thread';
import { toUserMessage } from '@/lib/errors';
import { ErrorState, ErrorText, ListRow, Loading, Screen } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { spacing } from '@/ui/theme';

const when = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('es', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

const PRIORITIES = (Object.keys(PRIORITY_LABEL) as TicketPriority[]).map((p) => ({
  value: p,
  label: PRIORITY_LABEL[p],
}));
const STATES = (['open', 'waiting', 'resolved', 'closed'] as TicketStatus[]).map((s) => ({
  value: s,
  label: STATUS_LABEL[s],
}));

/** One ticket for the team: conversation, reply, state and priority. */
export default function StaffTicketScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const ticket = useQuery({
    queryKey: supportKeys.staffTicket(id),
    queryFn: () => fetchStaffTicket(id),
  });

  if (ticket.isPending) return <Loading />;
  if (ticket.error && !ticket.data)
    return (
      <Screen>
        <ErrorState error={ticket.error} onRetry={() => ticket.refetch()} />
      </Screen>
    );
  return <Detail ticket={ticket.data.ticket} messages={ticket.data.messages} />;
}

function Detail({
  ticket: t,
  messages,
}: {
  ticket: StaffTicket;
  messages: Awaited<ReturnType<typeof fetchStaffTicket>>['messages'];
}) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['support'] });

  async function change(c: { state?: TicketStatus; priority?: TicketPriority }) {
    setError(null);
    try {
      await updateTicket(t.id, c);
      haptics.tap();
      await refresh();
    } catch (e) {
      setError(toUserMessage(e));
    }
  }

  const device = Object.entries(t.device ?? {})
    .map(([k, v]) => `${k}: ${String(v)}`)
    .join(' · ');

  return (
    <Screen>
      <Stack.Screen options={{ title: `Consulta #${t.number}` }} />
      <SettingsCard>
        <ListRow title="Persona" value={t.name ?? t.email ?? 'Sin nombre'} />
        {t.email ? (
          <>
            <RowDivider />
            <ListRow title="Correo" value={t.email} />
          </>
        ) : null}
        <RowDivider />
        <ListRow
          title="Tema"
          value={`${categoryLabel(t.category)} · ${t.channel === 'web' ? 'Web' : 'App'}`}
        />
        <RowDivider />
        <ListRow title="Plazo" value={`${SLA_LABEL[t.sla]} · ${when(t.first_response_due)}`} />
        {device ? (
          <>
            <RowDivider />
            <ListRow title="Equipo" subtitle={device} />
          </>
        ) : null}
      </SettingsCard>

      <SettingsSection title="Conversación" icon="chatbubbles-outline">
        <Thread messages={messages} me="staff" />
        {t.status === 'closed' ? null : (
          <Composer
            placeholder="Respuesta para la persona"
            label="Enviar respuesta"
            onSend={async (body) => {
              await replyToTicket(t.id, body);
              haptics.success();
              await refresh();
            }}
          />
        )}
      </SettingsSection>

      <SettingsSection title="Estado" icon="flag-outline">
        <Chips
          label="Estado"
          options={STATES}
          value={t.status}
          onChange={(s) => void change({ state: s })}
        />
      </SettingsSection>
      <SettingsSection title="Prioridad" icon="speedometer-outline">
        <Chips
          label="Prioridad"
          options={PRIORITIES}
          value={t.priority}
          onChange={(p) => void change({ priority: p })}
        />
      </SettingsSection>
      {error ? <ErrorText>{error}</ErrorText> : null}
      <View style={styles.end} />
    </Screen>
  );
}

const styles = StyleSheet.create({ end: { height: spacing.lg } });
