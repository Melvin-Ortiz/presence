import { useQueryClient } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { PeopleSkeleton } from '@/features/chat/people-ui';
import { friendKeys, unblockUser } from '@/features/friends/api';
import { useBlocked } from '@/features/friends/hooks';
import { FootNote, ListCard, PersonRow, PillAction } from '@/features/friends/ui';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { EmptyState, ErrorState, ErrorText, Screen, Text } from '@/ui/components';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { spacing } from '@/ui/theme';

/** People I blocked, with a one-tap unblock. */
export default function Blocked() {
  const headerOptions = useIdentityHeaderOptions();
  const queryClient = useQueryClient();
  const blocked = useBlocked();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onUnblock(userId: string) {
    setBusy(userId);
    setError(null);
    try {
      await unblockUser(userId);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: friendKeys.blocked }),
        queryClient.invalidateQueries({ queryKey: friendKeys.relationship(userId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.circles }),
      ]);
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(null);
    }
  }

  const list = blocked.data ?? [];

  return (
    <Screen>
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <IdentityHeader
        art={<HeaderArt name="headerPrivacy" />}
        bleed={spacing.lg}
        style={styles.header}
      >
        <View style={styles.heroText}>
          <Text variant="title" accessibilityRole="header">
            Bloqueados
          </Text>
          <Text tone="muted">No te escriben ni te ven.</Text>
        </View>
      </IdentityHeader>
      <ErrorText>{error}</ErrorText>
      {blocked.isPending ? (
        <PeopleSkeleton rows={2} />
      ) : blocked.error && !blocked.data ? (
        <ErrorState error={blocked.error} onRetry={() => blocked.refetch()} />
      ) : list.length === 0 ? (
        <EmptyState
          illustration="emptyArchive"
          title="No has bloqueado a nadie"
          body="Puedes bloquear desde el perfil de alguien."
        />
      ) : (
        <>
          <ListCard>
            {list.map((b, i) => (
              <PersonRow
                key={b.user_id}
                first={i === 0}
                person={b}
                subtitle="Bloqueado"
                right={
                  <PillAction
                    label="Desbloquear"
                    icon="lock-open-outline"
                    busy={busy === b.user_id}
                    disabled={!!busy}
                    onPress={() => void onUnblock(b.user_id)}
                  />
                }
              />
            ))}
          </ListCard>
          <FootNote>Desbloquear no los vuelve a agregar como amigos.</FootNote>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { marginTop: -spacing.lg },
  heroText: { gap: spacing.xs, maxWidth: '58%' },
});
