import { useQueryClient } from '@tanstack/react-query';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { PeopleSkeleton } from '@/features/chat/people-ui';
import {
  cancelFriendRequest,
  friendKeys,
  respondCircleRequest,
  respondFriendRequest,
} from '@/features/friends/api';
import { useFriends, useSocialInbox } from '@/features/friends/hooks';
import { filterFriends, mutualLabel, presenceLabel } from '@/features/friends/model';
import { FootNote, ListCard, PersonRow, RoundAction } from '@/features/friends/ui';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import {
  EmptyState,
  ErrorState,
  ErrorText,
  Button,
  Segmented,
  Screen,
  Text,
} from '@/ui/components';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { QuickAction, QuickActions } from '@/ui/QuickAction';
import { SearchField } from '@/ui/SearchField';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

type Tab = 'friends' | 'requests';
const SEARCH_FROM = 6;

/** Friends and everything waiting for an answer (friend requests, circle invitations). */
export default function Friends() {
  const t = useTheme();
  const me = useUserId();
  const headerOptions = useIdentityHeaderOptions();
  const queryClient = useQueryClient();
  const params = useLocalSearchParams<{ tab?: string }>();
  const friends = useFriends();
  const { requests, circleRequests, pending } = useSocialInbox(me);
  const [tab, setTab] = useState<Tab>(params.tab === 'requests' ? 'requests' : 'friends');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const now = new Date();
  const list = friends.data ?? [];
  const shown = filterFriends(list, query, now);
  const incoming = useMemo(
    () => (requests.data ?? []).filter((r) => r.direction === 'incoming'),
    [requests.data],
  );
  const outgoing = useMemo(
    () => (requests.data ?? []).filter((r) => r.direction === 'outgoing'),
    [requests.data],
  );
  const invites = circleRequests.data ?? [];

  async function act(key: string, task: () => Promise<void>) {
    setBusy(key);
    setError(null);
    try {
      await task();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: friendKeys.requests }),
        queryClient.invalidateQueries({ queryKey: friendKeys.friends }),
        queryClient.invalidateQueries({ queryKey: friendKeys.circleRequests }),
      ]);
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(null);
    }
  }

  const requestsTotal = incoming.length + outgoing.length + invites.length;

  return (
    <Screen>
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <IdentityHeader
        art={<HeaderArt name="headerNewGroup" />}
        bleed={spacing.lg}
        style={styles.header}
      >
        <View style={styles.heroText}>
          <Text variant="title" accessibilityRole="header">
            Amigos
          </Text>
          <Text tone="muted">Tu gente, en un lugar.</Text>
          {list.length > 0 ? (
            <View style={[styles.countPill, { backgroundColor: t.colors.primarySoft }]}>
              <Text variant="label" tone="primary">
                {list.length === 1 ? '1 amigo' : `${list.length} amigos`}
              </Text>
            </View>
          ) : null}
        </View>
      </IdentityHeader>

      <QuickActions>
        <QuickAction
          art="invite"
          title="Agregar"
          body="Suma amigos"
          primary
          onPress={() => router.push('/friends/add')}
        />
        <QuickAction
          art="createCircle"
          title="Nuevo círculo"
          body="Con tus amigos"
          onPress={() => router.push('/circles/new')}
        />
      </QuickActions>

      <Segmented<Tab>
        label="Ver"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'friends', label: 'Amigos', icon: 'people-outline' },
          {
            value: 'requests',
            label: pending > 0 ? `Solicitudes · ${pending}` : 'Solicitudes',
            icon: 'mail-unread-outline',
          },
        ]}
      />

      <ErrorText>{error}</ErrorText>

      {tab === 'friends' ? (
        friends.isPending ? (
          <PeopleSkeleton />
        ) : friends.error && !friends.data ? (
          <ErrorState error={friends.error} onRetry={() => friends.refetch()} />
        ) : list.length === 0 ? (
          <EmptyState
            illustration="emptyGroupPeople"
            title="Aún no tienes amigos"
            body="Agrega a gente de tus círculos."
            action={
              <Button
                label="Agregar amigos"
                icon="person-add-outline"
                onPress={() => router.push('/friends/add')}
              />
            }
          />
        ) : (
          <>
            {list.length >= SEARCH_FROM ? (
              <SearchField
                value={query}
                onChange={setQuery}
                placeholder="Buscar amigos"
                label="Buscar amigos"
              />
            ) : null}
            <ListCard title={query.trim() ? 'Resultados' : 'Tus amigos'}>
              {shown.length === 0 ? (
                <View style={styles.noMatch}>
                  <Text tone="muted" align="center">
                    {`Nadie coincide con «${query.trim()}».`}
                  </Text>
                </View>
              ) : null}
              {shown.map((f, i) => (
                <PersonRow
                  key={f.user_id}
                  person={f}
                  first={i === 0}
                  subtitle={presenceLabel(f.last_seen_at, now) ?? f.status_text}
                  subtitleTone={
                    presenceLabel(f.last_seen_at, now) === 'En línea' ? 'primary' : 'muted'
                  }
                  hint="Abre su perfil"
                  onPress={() =>
                    router.push({ pathname: '/people/[id]', params: { id: f.user_id } })
                  }
                />
              ))}
            </ListCard>
            <FootNote>Ser amigos no comparte tu ubicación.</FootNote>
          </>
        )
      ) : requests.isPending || circleRequests.isPending ? (
        <PeopleSkeleton rows={2} />
      ) : (requests.error && !requests.data) || (circleRequests.error && !circleRequests.data) ? (
        <ErrorState
          error={requests.error ?? circleRequests.error}
          onRetry={() => Promise.all([requests.refetch(), circleRequests.refetch()])}
        />
      ) : requestsTotal === 0 ? (
        <EmptyState
          illustration="emptyArchive"
          title="Nada pendiente"
          body="Aquí verás las solicitudes e invitaciones."
        />
      ) : (
        <>
          {invites.length > 0 ? (
            <ListCard title="Invitaciones a círculos">
              {invites.map((c, i) => (
                <PersonRow
                  key={c.id}
                  first={i === 0}
                  person={{
                    user_id: c.circle_id,
                    display_name: c.circle_name,
                    avatar_url: null,
                    avatar_emoji: '👥',
                    color: t.colors.primary,
                  }}
                  subtitle={`De ${c.inviter_name} · ${c.member_count === 1 ? '1 miembro' : `${c.member_count} miembros`}`}
                  right={
                    <View style={styles.actions}>
                      <RoundAction
                        icon="close"
                        label={`Rechazar la invitación a ${c.circle_name}`}
                        tone="outline"
                        busy={busy === `${c.id}:no`}
                        disabled={!!busy}
                        onPress={() =>
                          void act(`${c.id}:no`, async () => {
                            await respondCircleRequest(c.id, false);
                          })
                        }
                      />
                      <RoundAction
                        icon="checkmark"
                        label={`Unirme a ${c.circle_name}`}
                        tone="solid"
                        busy={busy === `${c.id}:yes`}
                        disabled={!!busy}
                        onPress={() =>
                          void act(`${c.id}:yes`, async () => {
                            const circleId = await respondCircleRequest(c.id, true);
                            await queryClient.invalidateQueries({ queryKey: queryKeys.circles });
                            if (circleId) {
                              router.push({ pathname: '/circles/[id]', params: { id: circleId } });
                            }
                          })
                        }
                      />
                    </View>
                  }
                />
              ))}
            </ListCard>
          ) : null}

          {incoming.length > 0 ? (
            <ListCard title="Recibidas">
              {incoming.map((r, i) => (
                <PersonRow
                  key={r.id}
                  first={i === 0}
                  person={r}
                  subtitle={mutualLabel(r.mutual_friends) ?? 'Quiere ser tu amigo'}
                  onPress={() =>
                    router.push({ pathname: '/people/[id]', params: { id: r.user_id } })
                  }
                  hint="Abre su perfil"
                  right={
                    <View style={styles.actions}>
                      <RoundAction
                        icon="close"
                        label={`Rechazar a ${r.display_name}`}
                        tone="outline"
                        busy={busy === `${r.id}:no`}
                        disabled={!!busy}
                        onPress={() =>
                          void act(`${r.id}:no`, () => respondFriendRequest(r.id, false))
                        }
                      />
                      <RoundAction
                        icon="checkmark"
                        label={`Aceptar a ${r.display_name}`}
                        tone="solid"
                        busy={busy === `${r.id}:yes`}
                        disabled={!!busy}
                        onPress={() =>
                          void act(`${r.id}:yes`, () => respondFriendRequest(r.id, true))
                        }
                      />
                    </View>
                  }
                />
              ))}
            </ListCard>
          ) : null}

          {outgoing.length > 0 ? (
            <ListCard title="Enviadas">
              {outgoing.map((r, i) => (
                <PersonRow
                  key={r.id}
                  first={i === 0}
                  person={r}
                  subtitle="Esperando respuesta"
                  onPress={() =>
                    router.push({ pathname: '/people/[id]', params: { id: r.user_id } })
                  }
                  hint="Abre su perfil"
                  right={
                    <RoundAction
                      icon="close"
                      label={`Cancelar la solicitud a ${r.display_name}`}
                      tone="outline"
                      busy={busy === r.id}
                      disabled={!!busy}
                      onPress={() => void act(r.id, () => cancelFriendRequest(r.id))}
                    />
                  }
                />
              ))}
            </ListCard>
          ) : null}
          <FootNote>Un círculo comparte tu ubicación solo si aceptas.</FootNote>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { marginTop: -spacing.lg },
  heroText: { gap: spacing.xs, maxWidth: '58%' },
  countPill: {
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  actions: { flexDirection: 'row', gap: spacing.sm },
  noMatch: { padding: spacing.lg },
});
