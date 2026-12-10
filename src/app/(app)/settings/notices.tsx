import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  appealAction,
  fetchMyReports,
  fetchNotices,
  fetchRestriction,
  modKeys,
  type Notice,
} from '@/features/moderation/api';
import {
  actionDuration,
  actionLabel,
  APPEAL_MAX,
  appealError,
  reasonLabel,
  reportStatusLabel,
  restrictionState,
  restrictionText,
} from '@/features/moderation/model';
import {
  RowDivider,
  SettingsCard,
  SettingsRow,
  SettingsSection,
} from '@/features/settings/components';
import { toUserMessage } from '@/lib/errors';
import {
  Button,
  ErrorState,
  ErrorText,
  Field,
  Icon,
  Screen,
  Skeleton,
  Text,
} from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const day = (iso: string) =>
  new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'short' });

/** Notices about my account (with appeals) and the status of what I reported. */
export default function Notices() {
  const t = useTheme();
  const restriction = useQuery({ queryKey: modKeys.restriction, queryFn: fetchRestriction });
  const notices = useQuery({ queryKey: modKeys.notices, queryFn: fetchNotices });
  const reports = useQuery({ queryKey: modKeys.myReports, queryFn: fetchMyReports });
  const state = restrictionState(restriction.data);
  const banner = restrictionText(state);

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Avisos y reportes' }} />

      {banner ? (
        <View style={[styles.banner, { backgroundColor: t.colors.dangerSoft }]}>
          <Icon name="alert-circle" size={22} color={t.colors.danger} />
          <Text variant="label" tone="danger" style={styles.flex}>
            {banner}
          </Text>
        </View>
      ) : null}

      <SettingsSection title="Avisos de tu cuenta" icon="information-circle-outline">
        {notices.isPending ? (
          <Skeleton width="100%" height={96} rounded={16} />
        ) : notices.error && !notices.data ? (
          <ErrorState error={notices.error} onRetry={() => notices.refetch()} />
        ) : notices.data.length === 0 ? (
          <SettingsCard>
            <View style={styles.empty}>
              <Icon name="checkmark-circle" size={22} color={t.colors.ok} />
              <Text tone="muted">Tu cuenta no tiene avisos.</Text>
            </View>
          </SettingsCard>
        ) : (
          notices.data.map((n) => <NoticeCard key={n.id} notice={n} />)
        )}
      </SettingsSection>

      <SettingsSection title="Tus reportes" icon="flag-outline">
        {reports.isPending ? (
          <Skeleton width="100%" height={64} rounded={16} />
        ) : reports.error && !reports.data ? (
          <ErrorState error={reports.error} onRetry={() => reports.refetch()} />
        ) : reports.data.length === 0 ? (
          <SettingsCard>
            <View style={styles.empty}>
              <Text tone="muted">No has reportado a nadie.</Text>
            </View>
          </SettingsCard>
        ) : (
          <SettingsCard>
            {reports.data.map((r, i) => (
              <View key={r.id}>
                {i === 0 ? null : <RowDivider />}
                <SettingsRow
                  icon="flag-outline"
                  title={`${reasonLabel(r.reason)} · ${r.target_name}`}
                  subtitle={`${day(r.created_at)} · ${reportStatusLabel(r.status, r.resolution)}`}
                />
              </View>
            ))}
          </SettingsCard>
        )}
      </SettingsSection>

      <SettingsCard>
        <SettingsRow
          icon="book-outline"
          title="Normas de la comunidad"
          subtitle="Qué se permite y qué no"
          onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'normas' } })}
        />
      </SettingsCard>
    </Screen>
  );
}

function NoticeCard({ notice }: { notice: Notice }) {
  const t = useTheme();
  const queryClient = useQueryClient();
  const [writing, setWriting] = useState(false);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const duration = actionDuration(notice.action, notice.ends_at);

  async function onAppeal() {
    const invalid = appealError(body);
    if (invalid) return setError(invalid);
    setBusy(true);
    setError(null);
    try {
      await appealAction(notice.id, body);
      haptics.success();
      setWriting(false);
      await queryClient.invalidateQueries({ queryKey: modKeys.notices });
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const outcome = notice.reverted_at
    ? notice.appeal_status === 'overturned'
      ? 'Apelación aceptada: se retiró.'
      : 'Se retiró.'
    : notice.appeal_status === 'pending'
      ? 'Apelación en revisión.'
      : notice.appeal_status === 'upheld'
        ? 'Apelación revisada: se mantiene.'
        : null;

  return (
    <SettingsCard>
      <View style={styles.notice}>
        <View style={styles.row}>
          <Text variant="bodyStrong" numberOfLines={1} style={styles.flex}>
            {actionLabel(notice.action)}
          </Text>
          <Text variant="caption" tone="muted">
            {day(notice.created_at)}
          </Text>
        </View>
        <Text variant="caption" tone="muted" numberOfLines={1}>
          {`Norma: ${reasonLabel(notice.rule)}${duration ? ` · ${duration}` : ''}`}
        </Text>
        <Text>{notice.note_to_user}</Text>
        {outcome ? (
          <Text variant="label" tone={notice.reverted_at ? 'primary' : 'muted'}>
            {outcome}
          </Text>
        ) : null}
        {notice.can_appeal && !writing ? (
          <Button
            label="Apelar"
            variant="secondary"
            icon="chatbox-ellipses-outline"
            onPress={() => setWriting(true)}
          />
        ) : null}
        {writing ? (
          <View style={[styles.appeal, { borderColor: t.colors.border }]}>
            <Field
              label="¿Por qué crees que es un error?"
              value={body}
              onChangeText={setBody}
              multiline
              maxLength={APPEAL_MAX}
              style={styles.appealInput}
              hint="Lo revisa otra persona del equipo."
            />
            <ErrorText>{error}</ErrorText>
            <Button label="Enviar apelación" loading={busy} onPress={() => void onAppeal()} />
          </View>
        ) : null}
      </View>
    </SettingsCard>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
  },
  empty: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  notice: { padding: spacing.md, gap: spacing.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  appeal: { gap: spacing.sm, paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth },
  appealInput: { minHeight: 88, textAlignVertical: 'top', paddingTop: spacing.sm },
});
