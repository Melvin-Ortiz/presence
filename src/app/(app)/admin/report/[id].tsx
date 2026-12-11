import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import {
  fetchReport,
  modKeys,
  setReportStatus,
  takeAction,
  type ReportDetail,
} from '@/features/moderation/api';
import {
  ACTION_LABELS,
  DURATION_OPTIONS,
  REPORT_REASONS,
  reasonLabel,
  restrictionState,
  restrictionText,
  type ModAction,
  type ReportReason,
} from '@/features/moderation/model';
import { Chips, PriorityTag } from '@/features/moderation/ui';
import { RowDivider, SettingsCard, SettingsSection } from '@/features/settings/components';
import { toUserMessage } from '@/lib/errors';
import {
  Button,
  ErrorState,
  ErrorText,
  Field,
  ListRow,
  Loading,
  Screen,
  Text,
} from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const when = (iso: string) =>
  new Date(iso).toLocaleString('es', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

/** One report: context, evidence and the actions a moderator can take. */
export default function ReportDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const report = useQuery({ queryKey: modKeys.report(id), queryFn: () => fetchReport(id) });

  if (report.isPending) return <Loading />;
  if (report.error && !report.data)
    return (
      <Screen>
        <ErrorState error={report.error} onRetry={() => report.refetch()} />
      </Screen>
    );
  return <Detail report={report.data} />;
}

function Detail({ report }: { report: ReportDetail }) {
  const t = useTheme();
  const queryClient = useQueryClient();
  const [action, setAction] = useState<ModAction>('warn');
  const [rule, setRule] = useState<ReportReason>(report.reason as ReportReason);
  const [days, setDays] = useState<number>(7);
  const [note, setNote] = useState('');
  const [internal, setInternal] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const resolved = report.status === 'resolved';
  const current = restrictionText(restrictionState(report));
  const actions = (Object.keys(ACTION_LABELS) as ModAction[])
    .filter((a) => a !== 'remove_content' || report.message_id || report.circle_id)
    .map((a) => ({
      value: a,
      label: a === 'remove_content' && report.circle_id ? 'Renombrar círculo' : ACTION_LABELS[a],
    }));

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['mod-queue'] }),
      queryClient.invalidateQueries({ queryKey: modKeys.report(report.id) }),
    ]);
  }

  async function run(task: () => Promise<unknown>, after: () => void) {
    setBusy(true);
    setError(null);
    try {
      await task();
      haptics.success();
      await refresh();
      after();
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function onApply() {
    if (!note.trim()) return setError('Explica a la persona por qué.');
    Alert.alert(`¿Aplicar «${ACTION_LABELS[action]}»?`, `A ${report.target_name}.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Aplicar',
        style: action === 'warn' ? 'default' : 'destructive',
        onPress: () =>
          void run(
            () =>
              takeAction({
                target: report.target_user_id,
                action,
                rule,
                noteToUser: note,
                report: report.id,
                days: action === 'mute' || action === 'suspend' ? days : null,
                message: action === 'remove_content' ? report.message_id : null,
                internalNote: internal,
              }),
            () => router.back(),
          ),
      },
    ]);
  }

  function onClose(outcome: 'no_violation' | 'duplicate') {
    void run(
      () => setReportStatus(report.id, 'resolved', outcome),
      () => router.back(),
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Reporte' }} />
      <View style={styles.head}>
        <Text variant="title" numberOfLines={1} style={styles.flex}>
          {reasonLabel(report.reason)}
        </Text>
        <PriorityTag priority={report.priority} />
      </View>
      <Text tone="muted" numberOfLines={1}>
        {`${when(report.created_at)} · de ${report.reporter_name ?? 'cuenta eliminada'}`}
      </Text>

      <SettingsCard>
        <ListRow
          icon={report.circle_id ? 'people-outline' : 'person-outline'}
          title={report.circle_name ? `Creado por ${report.target_name}` : report.target_name}
          subtitle={[
            report.target_username ? `@${report.target_username}` : null,
            report.prior_actions > 0 ? `${report.prior_actions} medidas activas` : 'Sin medidas',
          ]
            .filter(Boolean)
            .join(' · ')}
          onPress={() =>
            router.push({ pathname: '/people/[id]', params: { id: report.target_user_id } })
          }
        />
        {current ? (
          <>
            <RowDivider />
            <ListRow icon="alert-circle-outline" title={current} destructive />
          </>
        ) : null}
      </SettingsCard>

      {report.comment ? (
        <SettingsSection title="Lo que cuenta" icon="chatbox-outline">
          <SettingsCard>
            <View style={styles.pad}>
              <Text>{report.comment}</Text>
            </View>
          </SettingsCard>
        </SettingsSection>
      ) : null}

      {report.evidence.length > 0 ? (
        <SettingsSection
          title={report.circle_id ? 'Círculo' : 'Mensajes'}
          icon={report.circle_id ? 'people-outline' : 'chatbubbles-outline'}
        >
          <View style={styles.evidence}>
            {report.evidence.map((m) => (
              <View
                key={m.id}
                style={[
                  styles.bubble,
                  {
                    backgroundColor: t.colors.bubbleTheirs,
                    borderColor: m.id === report.message_id ? t.colors.danger : 'transparent',
                  },
                ]}
              >
                <Text>{m.kind === 'text' ? (m.body ?? '') : `[${m.kind}]`}</Text>
                <Text variant="caption" tone="muted">
                  {when(m.created_at)}
                </Text>
              </View>
            ))}
          </View>
        </SettingsSection>
      ) : null}

      {resolved ? (
        <Text tone="muted" align="center">
          Este reporte ya está cerrado.
        </Text>
      ) : (
        <>
          <SettingsSection title="Medida" icon="shield-outline">
            <View style={styles.gap}>
              <Chips label="Medida" options={actions} value={action} onChange={setAction} />
              {action === 'mute' || action === 'suspend' ? (
                <Chips
                  label="Duración"
                  options={DURATION_OPTIONS}
                  value={days}
                  onChange={setDays}
                />
              ) : null}
              <Text variant="label">Norma incumplida</Text>
              <Chips label="Norma" options={REPORT_REASONS} value={rule} onChange={setRule} />
            </View>
          </SettingsSection>
          <Field
            label="Mensaje para la persona"
            placeholder="Qué hizo y qué norma incumple"
            value={note}
            onChangeText={setNote}
            multiline
            maxLength={500}
            style={styles.multi}
            hint="Lo verá en Avisos y reportes."
          />
          <Field
            label="Nota interna"
            placeholder="Opcional, solo para el equipo"
            value={internal}
            onChangeText={setInternal}
            multiline
            maxLength={1000}
            style={styles.multi}
          />
          <ErrorText>{error}</ErrorText>
          <Button label="Aplicar medida" icon="shield-checkmark" loading={busy} onPress={onApply} />
          <View style={styles.row}>
            <View style={styles.flex}>
              <Button
                label="Sin infracción"
                variant="secondary"
                disabled={busy}
                onPress={() => onClose('no_violation')}
              />
            </View>
            <View style={styles.flex}>
              <Button
                label="Duplicado"
                variant="secondary"
                disabled={busy}
                onPress={() => onClose('duplicate')}
              />
            </View>
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  pad: { padding: spacing.md },
  gap: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  evidence: { gap: spacing.xs },
  bubble: {
    alignSelf: 'flex-start',
    maxWidth: '88%',
    padding: spacing.sm + 2,
    borderRadius: radius.lg,
    borderWidth: 1.5,
    gap: 2,
  },
  multi: { minHeight: 72, textAlignVertical: 'top', paddingTop: spacing.sm },
});
