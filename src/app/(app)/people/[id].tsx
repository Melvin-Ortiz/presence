import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect, Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useUserId } from '@/features/auth/session';
import { fetchCircleMates, openDirectChat } from '@/features/chat/api';
import {
  blockUser,
  cancelFriendRequest,
  fetchPublicProfile,
  fetchRelationship,
  friendKeys,
  removeFriend,
  respondFriendRequest,
  sendFriendRequest,
  unblockUser,
} from '@/features/friends/api';
import { useFriends, useSocialInbox } from '@/features/friends/hooks';
import { useMyGuardians } from '@/features/family/api';
import { fetchMyHides, hideKeys, setLocationHide } from '@/features/hides/api';
import { mutualLabel, presenceLabel, primaryAction, relationLabel } from '@/features/friends/model';
import { ListCard } from '@/features/friends/ui';
import { fetchProfile } from '@/features/profile/api';
import {
  RowDivider,
  SettingsCard,
  SettingsRow,
  SettingsSection,
} from '@/features/settings/components';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import {
  isPaused,
  PAUSE_OPTIONS,
  pauseEndHint,
  pauseUntil,
  type PauseOption,
} from '@/location/pause';
import { ActionSheet } from '@/ui/ActionSheet';
import { Avatar, Button, EmptyState, ErrorText, Icon, Skeleton, Text } from '@/ui/components';
import { useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';
import { useTrackOnce } from '@/lib/telemetry/perf';

type Card = {
  display_name: string;
  avatar_url: string | null;
  avatar_emoji: string | null;
  color: string;
  status_text: string | null;
  username?: string | null;
  bio?: string | null;
};

/** Someone's profile, with what I can do depending on our relationship. */
export default function Person() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useUserId();
  const t = useTheme();
  const headerOptions = useIdentityHeaderOptions();
  const queryClient = useQueryClient();
  const relation = useQuery({
    queryKey: friendKeys.relationship(id),
    queryFn: () => fetchRelationship(id),
  });
  // What their privacy settings let me see; null when blocked or private.
  const publicProfile = useQuery({
    queryKey: friendKeys.profile(id),
    queryFn: () => fetchPublicProfile(id).catch(() => null),
  });
  // Fallback readable by RLS when we share a circle or are friends.
  const profile = useQuery({
    queryKey: friendKeys.person(id),
    queryFn: () => fetchProfile(id).catch(() => null),
  });
  const mates = useQuery({ queryKey: ['circle-mates', me], queryFn: () => fetchCircleMates(me) });
  useTrackOnce('profile_viewed', { relationship: relation.data?.state }, relation.isSuccess);
  const friends = useFriends();
  const { requests } = useSocialInbox(me);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hiding, setHiding] = useState(false);
  const hides = useQuery({ queryKey: hideKeys.mine, queryFn: fetchMyHides });
  // A restricted minor cannot hide from or block a guardian (family mode, D37).
  const isMyGuardian = useMyGuardians().includes(id);

  if (id === me) return <Redirect href="/settings/profile" />;

  const request = requests.data?.find((r) => r.user_id === id);
  const friend = friends.data?.find((f) => f.user_id === id);
  const mate = mates.data?.find((m) => m.user_id === id);
  const card: Card | null = publicProfile.data
    ? publicProfile.data
    : profile.data
      ? profile.data
      : request
        ? { ...request, status_text: null }
        : null;
  const state = relation.data?.state ?? 'none';
  const requestId = relation.data?.requestId ?? null;
  const action = primaryAction(state);
  const presence = friend ? presenceLabel(friend.last_seen_at, new Date()) : null;
  const mutual = publicProfile.data?.mutual_friends ?? request?.mutual_friends ?? 0;
  const canWrite =
    state !== 'friends' &&
    state !== 'blocked' &&
    (publicProfile.data?.message_permission === 'allowed' ||
      publicProfile.data?.message_permission === 'request');
  const subtitle = [relationLabel(state), mutualLabel(mutual)].filter(Boolean).join(' · ');

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: friendKeys.relationship(id) }),
      queryClient.invalidateQueries({ queryKey: friendKeys.requests }),
      queryClient.invalidateQueries({ queryKey: friendKeys.friends }),
      queryClient.invalidateQueries({ queryKey: friendKeys.blocked }),
      queryClient.invalidateQueries({ queryKey: friendKeys.person(id) }),
      queryClient.invalidateQueries({ queryKey: friendKeys.profile(id) }),
    ]);
  }

  async function run(task: () => Promise<unknown>) {
    setBusy(true);
    setError(null);
    try {
      await task();
      await refresh();
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function onPrimary() {
    switch (action.id) {
      case 'add':
        return void run(() => sendFriendRequest(id));
      case 'cancel':
        return requestId ? void run(() => cancelFriendRequest(requestId)) : undefined;
      case 'accept':
        return requestId ? void run(() => respondFriendRequest(requestId, true)) : undefined;
      case 'unblock':
        return void run(() => unblockUser(id));
      case 'message':
        return onWrite();
    }
  }

  function onWrite() {
    void run(async () => {
      const conv = await openDirectChat(id);
      router.push({ pathname: '/chats/[id]', params: { id: conv } });
    });
  }

  const name = card?.display_name ?? 'esta persona';
  const hide = hides.data?.find((h) => h.viewer_id === id) ?? null;
  const hidden = hide != null && isPaused(hide.until);

  function changeHide(until: string | null) {
    void run(async () => {
      await setLocationHide(id, until);
      await queryClient.invalidateQueries({ queryKey: hideKeys.mine });
    });
  }

  function onShowAgain() {
    Alert.alert(`¿Mostrarte a ${name}?`, 'Volverá a verte en el mapa en tiempo real.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Mostrarme', onPress: () => changeHide(null) },
    ]);
  }

  function onRemove() {
    Alert.alert(`¿Eliminar a ${name} de tus amigos?`, 'Los círculos que comparten no cambian.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: () => void run(() => removeFriend(id)) },
    ]);
  }

  function onBlock() {
    Alert.alert(
      `¿Bloquear a ${name}?`,
      'No podrá enviarte solicitudes ni mensajes, ni ver tu ubicación. No se le avisa.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Bloquear',
          style: 'destructive',
          onPress: () =>
            void run(async () => {
              await blockUser(id);
              await queryClient.invalidateQueries({ queryKey: queryKeys.circles });
            }),
        },
      ],
    );
  }

  const loading =
    relation.isPending || publicProfile.isPending || profile.isPending || requests.isPending;

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.flex, { backgroundColor: t.colors.background }]}
    >
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <ScrollView contentContainerStyle={styles.content}>
        {loading ? (
          <View style={styles.hero}>
            <Skeleton width={112} height={112} rounded={56} />
            <Skeleton width="50%" height={22} />
            <Skeleton width="30%" />
          </View>
        ) : !card && state !== 'blocked' ? (
          <EmptyState
            illustration="emptySearch"
            title="Perfil no disponible"
            body="Puede que haya eliminado su cuenta."
            action={<Button label="Volver" variant="secondary" onPress={() => router.back()} />}
          />
        ) : (
          <>
            <View style={styles.hero}>
              <Avatar
                name={card?.display_name ?? '?'}
                url={card?.avatar_url ?? null}
                emoji={card?.avatar_emoji}
                color={card?.color ?? t.colors.subtle}
                size={112}
                ring
              />
              <Text variant="title" align="center" accessibilityRole="header" numberOfLines={2}>
                {card?.display_name ?? 'Persona bloqueada'}
              </Text>
              {card?.username ? (
                <Text tone="muted" align="center" numberOfLines={1}>
                  @{card.username}
                </Text>
              ) : null}
              {card?.status_text ? (
                <Text tone="muted" align="center" numberOfLines={2}>
                  {card.status_text}
                </Text>
              ) : null}
              {subtitle || presence ? (
                <View style={[styles.chip, { backgroundColor: t.colors.primarySoft }]}>
                  <Text variant="label" tone="primary">
                    {[subtitle, presence].filter(Boolean).join(' · ')}
                  </Text>
                </View>
              ) : null}
            </View>

            <View style={styles.buttons}>
              <Button
                label={action.label}
                icon={
                  action.id === 'add'
                    ? 'person-add'
                    : action.id === 'message'
                      ? 'chatbubble-ellipses'
                      : action.id === 'accept'
                        ? 'checkmark'
                        : action.id === 'unblock'
                          ? 'lock-open-outline'
                          : 'close'
                }
                variant={
                  action.id === 'cancel' || action.id === 'unblock' ? 'secondary' : 'primary'
                }
                loading={busy}
                onPress={onPrimary}
              />
              {state === 'incoming' && requestId ? (
                <Button
                  label="Rechazar"
                  variant="secondary"
                  disabled={busy}
                  onPress={() => void run(() => respondFriendRequest(requestId, false))}
                />
              ) : null}
              {canWrite ? (
                <Button
                  label="Escribir"
                  icon="chatbubble-ellipses"
                  variant="secondary"
                  disabled={busy}
                  onPress={onWrite}
                />
              ) : null}
            </View>
            <ErrorText>{error}</ErrorText>

            {card?.bio ? (
              <ListCard title="Sobre mí">
                <View style={styles.bio}>
                  <Text>{card.bio}</Text>
                </View>
              </ListCard>
            ) : publicProfile.data && !publicProfile.data.full_view ? (
              <Pressable
                accessibilityRole="link"
                accessibilityLabel="Perfil limitado. Qué significa"
                hitSlop={10}
                onPress={() =>
                  Alert.alert(
                    'Perfil limitado',
                    `Solo ves el nombre y el @usuario de ${name}, porque no son amigos ni comparten un círculo, y ${name} no muestra su perfil a todos. Si se hacen amigos, verás su foto y su bio.`,
                  )
                }
                style={styles.limited}
              >
                <Text tone="primary" align="center" variant="caption" style={styles.limitedText}>
                  Perfil limitado
                </Text>
                <Icon name="information-circle-outline" size={16} color={t.colors.primary} />
              </Pressable>
            ) : null}

            {mate && mate.circles.length > 0 ? (
              <ListCard title="Círculos en común">
                {mate.circles.map((c, i) => (
                  <View key={c.id}>
                    {i === 0 ? null : <RowDivider />}
                    <SettingsRow
                      icon="people-outline"
                      title={c.name}
                      onPress={() =>
                        router.push({ pathname: '/circles/[id]', params: { id: c.id } })
                      }
                    />
                  </View>
                ))}
              </ListCard>
            ) : null}

            {mate && !isMyGuardian ? (
              <SettingsSection title="Tu ubicación" icon="location-outline">
                <SettingsCard>
                  {hidden ? (
                    <SettingsRow
                      icon="eye-outline"
                      title="Mostrarme en su mapa"
                      subtitle={hideSubtitle(hide.until)}
                      onPress={onShowAgain}
                    />
                  ) : (
                    <SettingsRow
                      icon="eye-off-outline"
                      title="Ocultarme de su mapa"
                      subtitle="Te verá “En pausa”. No se le avisa."
                      onPress={() => setHiding(true)}
                    />
                  )}
                </SettingsCard>
              </SettingsSection>
            ) : null}

            <SettingsSection title="Más opciones" icon="ellipsis-horizontal-circle-outline">
              <SettingsCard>
                {state === 'friends' ? (
                  <>
                    <SettingsRow
                      icon="person-remove-outline"
                      title="Eliminar de amigos"
                      onPress={onRemove}
                    />
                    <RowDivider />
                  </>
                ) : null}
                {isMyGuardian ? null : state === 'blocked' ? (
                  <SettingsRow
                    icon="lock-open-outline"
                    title="Desbloquear"
                    subtitle="Podrá volver a escribirte y verte."
                    onPress={() => void run(() => unblockUser(id))}
                  />
                ) : (
                  <SettingsRow
                    icon="ban-outline"
                    title="Bloquear"
                    subtitle="No se le avisa."
                    tone="danger"
                    onPress={onBlock}
                  />
                )}
                {isMyGuardian ? null : <RowDivider />}
                <SettingsRow
                  icon="flag-outline"
                  title="Reportar"
                  subtitle="No se le dice quién fue."
                  tone="danger"
                  onPress={() =>
                    router.push({
                      pathname: '/report',
                      params: { user: id, name: card?.display_name ?? '' },
                    })
                  }
                />
              </SettingsCard>
            </SettingsSection>
          </>
        )}
      </ScrollView>
      <ActionSheet
        visible={hiding}
        onClose={() => setHiding(false)}
        header={
          <View style={styles.sheetHead}>
            <Text variant="subheading">Ocultarte de {name}</Text>
            <Text tone="muted">
              Te verá “En pausa”. Tus círculos y los chats siguen igual, y no se le avisa. Si
              alguien del círculo le comenta dónde estás, podría notarlo.
            </Text>
          </View>
        }
        actions={[
          ...PAUSE_OPTIONS.map((o) => ({
            id: o.id,
            label:
              o.id === 'indefinite'
                ? 'Hasta que lo quite'
                : o.id === 'tomorrow'
                  ? `Hasta ${pauseEndHint(o.id).toLowerCase()}`
                  : `${o.short} · ${pauseEndHint(o.id).toLowerCase()}`,
            icon: HIDE_ICONS[o.id],
            onPress: () => changeHide(pauseUntil(o.id)),
          })),
          { id: 'cancel', label: 'Cancelar', icon: 'close' as const, onPress: () => undefined },
        ]}
      />
    </SafeAreaView>
  );
}

const HIDE_ICONS: Record<
  PauseOption,
  'time-outline' | 'moon-outline' | 'sunny-outline' | 'infinite-outline'
> = {
  '1h': 'time-outline',
  '8h': 'moon-outline',
  tomorrow: 'sunny-outline',
  indefinite: 'infinite-outline',
};

/** "No te ve hasta las 19:41", "No te ve hasta que lo quites". */
function hideSubtitle(until: string): string {
  if (until === 'infinity') return 'No te ve hasta que lo quites.';
  const t = new Date(until);
  const hhmm = `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}`;
  const today = t.toDateString() === new Date().toDateString();
  return today ? `No te ve hasta las ${hhmm}.` : `No te ve hasta mañana a las ${hhmm}.`;
}

const styles = StyleSheet.create({
  limited: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    gap: 6,
    paddingVertical: spacing.xs,
  },
  limitedText: { textDecorationLine: 'underline' },
  flex: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.lg },
  hero: { alignItems: 'center', gap: spacing.sm, paddingTop: spacing.md },
  chip: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 5,
    borderRadius: radius.pill,
    marginTop: spacing.xs,
  },
  buttons: { gap: spacing.sm },
  bio: { padding: spacing.md },
  sheetHead: { gap: 4, paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
});
