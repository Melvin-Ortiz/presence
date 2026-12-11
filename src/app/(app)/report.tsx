import { useQueryClient } from '@tanstack/react-query';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { friendKeys } from '@/features/friends/api';
import { modKeys, reportCircle, reportUser } from '@/features/moderation/api';
import {
  REPORT_COMMENT_MAX,
  REPORT_REASONS,
  reportError,
  type ReportReason,
} from '@/features/moderation/model';
import { RowDivider, SettingsCard, SettingsSection } from '@/features/settings/components';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import {
  Button,
  EmptyState,
  ErrorText,
  Field,
  Icon,
  ListRow,
  Screen,
  SwitchRow,
  Text,
} from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

/**
 * Report a person, or one of their messages. Nobody is told who reported. A message report
 * sends the last 5 messages from that person in that chat, so the team can see the context
 * without access to the rest of the chat.
 */
export default function Report() {
  const { user, name, message, circle } = useLocalSearchParams<{
    user?: string;
    name?: string;
    message?: string;
    circle?: string;
  }>();
  const t = useTheme();
  const queryClient = useQueryClient();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [comment, setComment] = useState('');
  const [block, setBlock] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const isCircle = Boolean(circle);
  const who = name?.trim() || (isCircle ? 'este círculo' : 'esta persona');

  async function onSend() {
    const invalid = reportError(reason, comment);
    if (invalid || !reason) return setError(invalid);
    setBusy(true);
    setError(null);
    try {
      if (circle) {
        await reportCircle({ circle, reason, comment });
      } else {
        await reportUser({
          target: user ?? '',
          reason,
          comment,
          message: message ?? null,
          alsoBlock: block,
        });
      }
      haptics.success();
      setDone(true);
      void queryClient.invalidateQueries({ queryKey: modKeys.myReports });
      if (block && user) {
        void queryClient.invalidateQueries({ queryKey: friendKeys.blocked });
        void queryClient.invalidateQueries({ queryKey: friendKeys.relationship(user) });
        void queryClient.invalidateQueries({ queryKey: queryKeys.circles });
      }
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Reporte enviado' }} />
        <EmptyState
          illustration="emptySearch"
          title="Gracias por avisarnos"
          body="Lo revisaremos. No le diremos quién reportó."
          action={<Button label="Listo" onPress={() => router.back()} />}
        />
        <Text variant="caption" tone="muted" align="center">
          Si estás en peligro, llama a emergencias.
        </Text>
      </Screen>
    );
  }

  return (
    <Screen>
      <Stack.Screen
        options={{
          title: isCircle ? 'Reportar círculo' : message ? 'Reportar mensaje' : 'Reportar',
        }}
      />
      <Text variant="title" accessibilityRole="header" numberOfLines={1}>
        {isCircle ? `Reportar «${who}»` : `Reportar a ${who}`}
      </Text>
      <Text tone="muted">No se le avisa quién reportó.</Text>

      <SettingsSection title="Motivo" icon="flag-outline">
        <SettingsCard>
          {REPORT_REASONS.map((r, i) => {
            const selected = reason === r.value;
            return (
              <View key={r.value}>
                {i === 0 ? null : <RowDivider />}
                <ListRow
                  title={r.label}
                  subtitle={r.hint}
                  icon={r.icon}
                  iconColor={r.value === 'minors' ? t.colors.danger : undefined}
                  chevron={false}
                  onPress={() => {
                    setReason(r.value);
                    setError(null);
                  }}
                  right={
                    <Icon
                      name={selected ? 'radio-button-on' : 'radio-button-off'}
                      size={22}
                      color={selected ? t.colors.primary : t.colors.subtle}
                    />
                  }
                />
              </View>
            );
          })}
        </SettingsCard>
      </SettingsSection>

      <Field
        label="Detalles"
        placeholder={reason === 'other' ? 'Cuéntanos qué pasa' : 'Opcional'}
        value={comment}
        onChangeText={setComment}
        multiline
        maxLength={REPORT_COMMENT_MAX}
        style={styles.comment}
        hint={`${comment.trim().length}/${REPORT_COMMENT_MAX}`}
      />

      {isCircle ? null : (
        <SettingsCard>
          <SwitchRow
            title={`Bloquear a ${who}`}
            subtitle="No podrá escribirte ni verte."
            icon="ban-outline"
            value={block}
            onValueChange={setBlock}
          />
        </SettingsCard>
      )}

      {message ? (
        <Text variant="caption" tone="muted">
          Se envían sus últimos 5 mensajes de este chat.
        </Text>
      ) : null}
      {isCircle ? (
        <Text variant="caption" tone="muted">
          Se envían el nombre y el tamaño del círculo. No se leen sus mensajes ni su mapa.
        </Text>
      ) : null}

      <ErrorText>{error}</ErrorText>
      <Button label="Enviar reporte" icon="send" loading={busy} onPress={() => void onSend()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  comment: { minHeight: 88, textAlignVertical: 'top', paddingTop: spacing.sm },
});
