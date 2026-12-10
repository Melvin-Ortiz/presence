import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { fetchCircleMates } from '@/features/chat/api';
import { filterMates, mateSubtitle } from '@/features/chat/people';
import { NoMatch, PeopleSkeleton } from '@/features/chat/people-ui';
import {
  cancelFriendRequest,
  friendKeys,
  respondFriendRequest,
  SEARCH_MAX_PAGES,
  SEARCH_PAGE,
  searchPeople,
  sendFriendRequest,
  type SearchResult,
} from '@/features/friends/api';
import { useBlocked, useFriends, useSocialInbox } from '@/features/friends/hooks';
import { mutualLabel, stateFromLists } from '@/features/friends/model';
import { FootNote, ListCard, PersonRow, PillAction } from '@/features/friends/ui';
import { toUserMessage } from '@/lib/errors';
import { Button, EmptyState, ErrorState, ErrorText, Screen, Text } from '@/ui/components';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { SearchField } from '@/ui/SearchField';
import { spacing } from '@/ui/theme';

/** Shortest query the server searches; shorter ones only filter my circles. */
const MIN_QUERY = 2;

function useDebounced(value: string, ms: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

/** Add friends: my circles first, then people who chose to appear in search. */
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

  const term = useDebounced(query.trim().replace(/^@/, ''), 400);
  const searching = term.length >= MIN_QUERY;
  const search = useInfiniteQuery({
    queryKey: friendKeys.search(term),
    queryFn: ({ pageParam }) => searchPeople(term, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last: SearchResult[], all) =>
      last.length === SEARCH_PAGE && all.length < SEARCH_MAX_PAGES ? all.length : undefined,
    enabled: searching,
    staleTime: 30_000,
  });

  const people = useMemo(() => mates.data ?? [], [mates.data]);
  const mateIds = useMemo(() => new Set(people.map((m) => m.user_id)), [people]);
  const found = (search.data?.pages.flat() ?? []).filter(
    (p) => !mateIds.has(p.id) && p.relationship !== 'friends',
  );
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
        queryClient.invalidateQueries({ queryKey: ['people-search'] }),
      ]);
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(null);
    }
  }

  function actionFor(userId: string) {
    const { state, requestId } = stateFromLists(userId, friends.data, requests.data, blocked.data);
    if (state === 'none')
      return (
        <PillAction
          label="Agregar"
          icon="person-add"
          active
          busy={busy === userId}
          disabled={!!busy}
          onPress={() => void act(userId, () => sendFriendRequest(userId))}
        />
      );
    if (state === 'outgoing' && requestId)
      return (
        <PillAction
          label="Enviada"
          icon="time-outline"
          busy={busy === userId}
          disabled={!!busy}
          onPress={() => void act(userId, () => cancelFriendRequest(requestId))}
        />
      );
    if (state === 'incoming' && requestId)
      return (
        <PillAction
          label="Aceptar"
          icon="checkmark"
          active
          busy={busy === userId}
          disabled={!!busy}
          onPress={() => void act(userId, () => respondFriendRequest(requestId, true))}
        />
      );
    if (state === 'blocked') return <PillAction label="Bloqueado" icon="ban-outline" />;
    return null;
  }

  function openPerson(userId: string) {
    router.push({ pathname: '/people/[id]', params: { id: userId } });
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
          <Text tone="muted">Por nombre o @usuario.</Text>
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
      ) : (
        <>
          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Nombre o @usuario"
            label="Buscar personas"
          />
          {people.length === 0 && !searching ? (
            <EmptyState
              illustration="emptyCircles"
              title="Busca a tu gente"
              body="Escribe su nombre o su @usuario."
            />
          ) : (
            <ListCard title="De tus círculos">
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
              {shown.map((m, i) => (
                <PersonRow
                  key={m.user_id}
                  first={i === 0}
                  person={m}
                  subtitle={mateSubtitle(m)}
                  hint="Abre su perfil"
                  onPress={() => openPerson(m.user_id)}
                  right={actionFor(m.user_id)}
                />
              ))}
            </ListCard>
          )}
          {searching ? (
            <ListCard title="En Presence">
              {search.isPending ? (
                <PeopleSkeleton />
              ) : search.error && !search.data ? (
                <View style={styles.allDone}>
                  <ErrorText>{toUserMessage(search.error)}</ErrorText>
                </View>
              ) : found.length === 0 ? (
                <View style={styles.allDone}>
                  <Text tone="muted" align="center">
                    Nadie más con ese nombre.
                  </Text>
                </View>
              ) : (
                found.map((p, i) => (
                  <PersonRow
                    key={p.id}
                    first={i === 0}
                    person={{ ...p, user_id: p.id }}
                    subtitle={
                      [p.username ? `@${p.username}` : null, mutualLabel(p.mutual_friends)]
                        .filter(Boolean)
                        .join(' · ') || null
                    }
                    hint="Abre su perfil"
                    onPress={() => openPerson(p.id)}
                    right={actionFor(p.id)}
                  />
                ))
              )}
            </ListCard>
          ) : null}
          {searching && search.hasNextPage ? (
            <Button
              label="Ver más"
              variant="secondary"
              loading={search.isFetchingNextPage}
              onPress={() => void search.fetchNextPage()}
            />
          ) : null}
          <FootNote>Solo aparece quien lo activó en su privacidad.</FootNote>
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
