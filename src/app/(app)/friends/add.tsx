import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { fetchCircleMates } from '@/features/chat/api';
import { filterMates, mateSubtitle } from '@/features/chat/people';
import { NoMatch, PeopleSkeleton } from '@/features/chat/people-ui';
import {
  cancelFriendRequest,
  friendKeys,
  respondFriendRequest,
  sendFriendRequest,
} from '@/features/friends/api';
import { useBlocked, useFriends, useSocialInbox } from '@/features/friends/hooks';
import { stateFromLists } from '@/features/friends/model';
import { FootNote, ListCard, PersonRow, PillAction } from '@/features/friends/ui';
import { toUserMessage } from '@/lib/errors';
import { EmptyState, ErrorState, ErrorText, Screen, Text } from '@/ui/components';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { SearchField } from '@/ui/SearchField';
import { spacing } from '@/ui/theme';

/** Add friends: people I already share a circle with, with one tap each. */
export default function AddFriends() {
  const me = useUserId();
  const headerOptions = useIdentityHeaderOptions();
  const queryClient = useQueryClient();
  const mates = useQuery({ queryKey: ['circle-mates', me], queryFn: () => fetchCircleMates(me) });
  const friends = useFriends();
  const blocked = useBlocked();
  const { requests } = useSocialInbox(me);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const people = useMemo(() => mates.data ?? [], [mates.data]);
  const shown = filterMates(people, query, null).filter(
    (m) => stateFromLists(m.user_id, friends.data, requests.data, blocked.data).state !== 'friends',
  );

  async function act(userId: string, task: () => Promise<unknown>) {
    setBusy(userId);
    setError(null);
    try {
      await task();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: friendKeys.requests }),
        queryClient.invalidateQueries({ queryKey: friendKeys.friends }),
      ]);
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(null);
    }
  }

  const loading = mates.isPending || friends.isPending || requests.isPending;
  const loadError = (mates.error && !mates.data) || (friends.error && !friends.data);

  return (
    <Screen>
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <IdentityHeader
        art={<HeaderArt name="headerJoin" />}
        bleed={spacing.lg}
        style={styles.header}
      >
        <View style={styles.heroText}>
          <Text variant="title" accessibilityRole="header">
            Agregar amigos
          </Text>
          <Text tone="muted">Empieza por tus círculos.</Text>
        </View>
      </IdentityHeader>

      <ErrorText>{error}</ErrorText>

      {loading ? (
        <PeopleSkeleton />
      ) : loadError ? (
        <ErrorState
          error={mates.error ?? friends.error}
          onRetry={() => Promise.all([mates.refetch(), friends.refetch()])}
        />
      ) : people.length === 0 ? (
        <EmptyState
          illustration="emptyCircles"
          title="Aún no hay nadie aquí"
          body="Únete a un círculo para encontrar a tu gente."
        />
      ) : (
        <>
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Buscar por nombre"
            label="Buscar en tus círculos"
          />
          <ListCard title={query.trim() ? 'Resultados' : 'De tus círculos'}>
            {shown.length === 0 ? (
              query.trim() ? (
                <NoMatch query={query} />
              ) : (
                <View style={styles.allDone}>
                  <Text tone="muted" align="center">
                    Ya eres amigo de todos.
                  </Text>
                </View>
              )
            ) : null}
            {shown.map((m, i) => {
              const { state, requestId } = stateFromLists(
                m.user_id,
                friends.data,
                requests.data,
                blocked.data,
              );
              return (
                <PersonRow
                  key={m.user_id}
                  first={i === 0}
                  person={m}
                  subtitle={mateSubtitle(m)}
                  hint="Abre su perfil"
                  onPress={() =>
                    router.push({ pathname: '/people/[id]', params: { id: m.user_id } })
                  }
                  right={
                    state === 'none' ? (
                      <PillAction
                        label="Agregar"
                        icon="person-add"
                        active
                        busy={busy === m.user_id}
                        disabled={!!busy}
                        onPress={() => void act(m.user_id, () => sendFriendRequest(m.user_id))}
                      />
                    ) : state === 'outgoing' && requestId ? (
                      <PillAction
                        label="Enviada"
                        icon="time-outline"
                        busy={busy === m.user_id}
                        disabled={!!busy}
                        onPress={() => void act(m.user_id, () => cancelFriendRequest(requestId))}
                      />
                    ) : state === 'incoming' && requestId ? (
                      <PillAction
                        label="Aceptar"
                        icon="checkmark"
                        active
                        busy={busy === m.user_id}
                        disabled={!!busy}
                        onPress={() =>
                          void act(m.user_id, () => respondFriendRequest(requestId, true))
                        }
                      />
                    ) : state === 'blocked' ? (
                      <PillAction label="Bloqueado" icon="ban-outline" />
                    ) : null
                  }
                />
              );
            })}
          </ListCard>
          <FootNote>Toca «Enviada» para cancelar una solicitud.</FootNote>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { marginTop: -spacing.lg },
  heroText: { gap: spacing.xs, maxWidth: '58%' },
  allDone: { padding: spacing.lg },
});
