import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { PeopleSkeleton } from '@/features/chat/people-ui';
import { fetchCircle, fetchMembers } from '@/features/circles/api';
import {
  cancelCircleRequest,
  fetchPendingCircleInvites,
  inviteFriendsToCircle,
} from '@/features/friends/api';
import { FriendPicker } from '@/features/friends/FriendPicker';
import { useFriends } from '@/features/friends/hooks';
import { FootNote, ListCard, PersonRow, RoundAction } from '@/features/friends/ui';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { Button, EmptyState, ErrorState, ErrorText, Screen, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { spacing } from '@/ui/theme';

const pendingKey = (id: string) => ['circle-pending-invites', id] as const;

/** Circle admins invite friends; each friend joins only after accepting. */
export default function InviteFriends() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useUserId();
  const headerOptions = useIdentityHeaderOptions();
  const queryClient = useQueryClient();
  const circle = useQuery({ queryKey: queryKeys.circle(id), queryFn: () => fetchCircle(id) });
  const members = useQuery({ queryKey: queryKeys.members(id), queryFn: () => fetchMembers(id) });
  const pending = useQuery({
    queryKey: pendingKey(id),
    queryFn: () => fetchPendingCircleInvites(id),
  });
  const friends = useFriends();
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<number | null>(null);

  const unavailable = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of members.data ?? []) map.set(m.user_id, 'Ya es miembro');
    for (const p of pending.data ?? []) map.set(p.user_id, 'Invitación enviada');
    return map;
  }, [members.data, pending.data]);

  async function onSend() {
    setBusy('send');
    setError(null);
    try {
      const n = await inviteFriendsToCircle(id, me, picked);
      haptics.success();
      setSent(n);
      setPicked([]);
      await queryClient.invalidateQueries({ queryKey: pendingKey(id) });
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(null);
    }
  }

  async function onCancel(requestId: string) {
    setBusy(requestId);
    setError(null);
    try {
      await cancelCircleRequest(requestId);
      await queryClient.invalidateQueries({ queryKey: pendingKey(id) });
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(null);
    }
  }

  const loading = friends.isPending || members.isPending || pending.isPending;
  const loadError = (friends.error && !friends.data) || (members.error && !members.data);
  const list = friends.data ?? [];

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
            Invitar amigos
          </Text>
          <Text tone="muted" numberOfLines={1}>
            {circle.data ? `A «${circle.data.name}».` : 'A tu círculo.'}
          </Text>
        </View>
      </IdentityHeader>

      <ErrorText>{error}</ErrorText>
      {sent !== null ? (
        <Text tone="primary" variant="label">
          {sent === 0
            ? 'Ya estaban invitados.'
            : sent === 1
              ? 'Invitación enviada.'
              : `${sent} invitaciones enviadas.`}
        </Text>
      ) : null}

      {loading ? (
        <PeopleSkeleton />
      ) : loadError ? (
        <ErrorState
          error={friends.error ?? members.error}
          onRetry={() => Promise.all([friends.refetch(), members.refetch()])}
        />
      ) : list.length === 0 ? (
        <EmptyState
          illustration="emptyGroupPeople"
          title="Aún no tienes amigos"
          body="Agrégalos o comparte el código."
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
          <FriendPicker
            title="Tus amigos"
            friends={list}
            picked={picked}
            unavailable={unavailable}
            onToggle={(uid) =>
              setPicked((p) => (p.includes(uid) ? p.filter((x) => x !== uid) : [...p, uid]))
            }
          />
          <Button
            label={picked.length > 0 ? `Invitar (${picked.length})` : 'Elige a quién invitar'}
            icon="paper-plane-outline"
            disabled={picked.length === 0}
            loading={busy === 'send'}
            onPress={() => void onSend()}
          />
        </>
      )}

      {(pending.data ?? []).length > 0 ? (
        <ListCard title="Esperando respuesta">
          {(pending.data ?? []).map((p, i) => (
            <PersonRow
              key={p.id}
              first={i === 0}
              person={{
                user_id: p.user_id,
                display_name: p.profile?.display_name ?? 'Amigo',
                avatar_url: p.profile?.avatar_url ?? null,
                avatar_emoji: p.profile?.avatar_emoji ?? null,
                color: p.profile?.color ?? '#6366F1',
              }}
              subtitle="Invitación enviada"
              right={
                <RoundAction
                  icon="close"
                  label="Retirar la invitación"
                  tone="outline"
                  busy={busy === p.id}
                  disabled={!!busy}
                  onPress={() => void onCancel(p.id)}
                />
              }
            />
          ))}
        </ListCard>
      ) : null}
      <FootNote>Nadie entra sin aceptar la invitación.</FootNote>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { marginTop: -spacing.lg },
  heroText: { gap: spacing.xs, maxWidth: '58%' },
});
