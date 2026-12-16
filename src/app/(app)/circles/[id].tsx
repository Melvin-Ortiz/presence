import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, Share, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useUserId } from '@/features/auth/session';
import { openDirectChat } from '@/features/chat/api';
import {
  createInvite,
  deleteCircle,
  fetchActiveInvite,
  fetchCircle,
  fetchCircleConversation,
  fetchMembers,
  leaveCircle,
  removeMember,
  renameCircle,
  setCircleAdmin,
  revokeInvite,
} from '@/features/circles/api';
import {
  CircleHero,
  CircleHeroSkeleton,
  CirclePrivacy,
  InviteCard,
  MemberItem,
  RenameSheet,
  StatsRow,
} from '@/features/circles/detail';
import { formatInviteCode } from '@/features/circles/invite-code';
import {
  createdLabel,
  filterMembers,
  inviteExpiry,
  leaveConsequence,
} from '@/features/circles/presentation';
import {
  createFamilyInvite,
  familyKey,
  fetchInviteRole,
  useFamilyCircle,
  useMyFamily,
} from '@/features/family/api';
import { roleLabel, type FamilyRole } from '@/features/family/rules';
import { rememberCircle } from '@/features/map/selected-circle';
import { fetchProfile } from '@/features/profile/api';
import {
  RowDivider,
  SettingsCard,
  SettingsRow,
  SettingsSection,
} from '@/features/settings/components';
import { isPaused } from '@/location/pause';
import { toUserMessage } from '@/lib/errors';
import { useOnline } from '@/lib/network';
import { queryKeys } from '@/lib/query';
import type { CircleMember } from '@/lib/types';
import { ActionSheet, type SheetAction } from '@/ui/ActionSheet';
import { Avatar, Button, ErrorState, ErrorText, Field, Skeleton, Text } from '@/ui/components';
import { useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const inviteKey = (id: string) => ['circle-invite', id] as const;
const PREVIEW = 6;
const SEARCH_FROM = 12;

export default function CircleDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useUserId();
  const t = useTheme();
  const online = useOnline();
  const headerOptions = useIdentityHeaderOptions();
  const queryClient = useQueryClient();
  const circle = useQuery({ queryKey: queryKeys.circle(id), queryFn: () => fetchCircle(id) });
  const members = useQuery({ queryKey: queryKeys.members(id), queryFn: () => fetchMembers(id) });
  const profile = useQuery({ queryKey: queryKeys.profile(me), queryFn: () => fetchProfile(me) });
  const isAdmin = !!members.data?.some((m) => m.user_id === me && m.role === 'admin');
  // The owner closes the circle and names admins; admins remove members, not other admins.
  const ownerId = circle.data?.owner_id ?? null;
  const isOwner = ownerId === me;
  const invite = useQuery({
    queryKey: inviteKey(id),
    queryFn: () => fetchActiveInvite(id),
    enabled: isAdmin,
    refetchInterval: 60_000, // the expiry text and a used code stay honest
  });

  const [error, setError] = useState<string | null>(null);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [chatBusy, setChatBusy] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<CircleMember | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [leaving, setLeaving] = useState(false);
  // Family circle (D37): roles, who can invite whom, and what the minor cannot do.
  const familyCircle = useFamilyCircle(id);
  const myFamily = useMyFamily();
  const isFamily = !!familyCircle.data?.family;
  const roles = familyCircle.data?.roles ?? {};
  const myRole = roles[me] ?? null;
  const restrictedHere = !!myFamily.data?.some((m) => m.circle_id === id && m.restricted);
  const [rolePicker, setRolePicker] = useState(false);

  const name = circle.data?.name ?? '';
  const code = invite.data?.code ?? null;
  const inviteRole = useQuery({
    queryKey: ['invite-role', id, code],
    queryFn: () => fetchInviteRole(id, code as string),
    enabled: isFamily && !!code,
  });
  const inviteTitle =
    inviteRole.data === 'guardian'
      ? 'Código para un tutor'
      : inviteRole.data === 'child'
        ? 'Código para un menor'
        : undefined;
  const expiry = invite.data ? inviteExpiry(invite.data.expires_at) : null;
  const paused = isPaused(profile.data?.sharing_paused_until);

  async function run(task: () => Promise<void>) {
    setError(null);
    try {
      await task();
    } catch (e) {
      setError(toUserMessage(e));
    }
  }

  async function onCreateInvite(role?: FamilyRole) {
    if (isFamily && !role) {
      setRolePicker(true);
      return;
    }
    setInviteBusy(true);
    await run(async () => {
      if (isFamily && role) await createFamilyInvite(id, role);
      else await createInvite(id);
      await queryClient.invalidateQueries({ queryKey: inviteKey(id) });
    });
    setInviteBusy(false);
  }

  function onRevoke() {
    if (!code) return;
    Alert.alert('¿Revocar el código?', 'Dejará de funcionar al instante.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Revocar',
        style: 'destructive',
        onPress: async () => {
          setInviteBusy(true);
          await run(async () => {
            await revokeInvite(id, code);
            await queryClient.invalidateQueries({ queryKey: inviteKey(id) });
          });
          setInviteBusy(false);
        },
      },
    ]);
  }

  async function onShare() {
    if (!code) return;
    await run(async () => {
      await Share.share({
        message: `Únete a «${name}» en Presence con el código ${formatInviteCode(code)}. ${expiry ?? ''}, sirve una vez.`,
      });
    });
  }

  function onMap() {
    rememberCircle(id);
    router.dismissTo({ pathname: '/', params: { circle: id } });
  }

  async function onChat() {
    setChatBusy(true);
    await run(async () => {
      const conv = await fetchCircleConversation(id);
      if (!conv) throw new Error('Este círculo aún no tiene chat.');
      router.push({ pathname: '/chats/[id]', params: { id: conv } });
    });
    setChatBusy(false);
  }

  async function onMessage(userId: string) {
    await run(async () => {
      const conv = await openDirectChat(userId);
      router.push({ pathname: '/chats/[id]', params: { id: conv } });
    });
  }

  function onToggleAdmin(m: CircleMember) {
    const who = m.profile?.display_name ?? 'esta persona';
    const makeAdmin = m.role !== 'admin';
    Alert.alert(
      makeAdmin ? `¿Hacer admin a ${who}?` : `¿Quitar admin a ${who}?`,
      makeAdmin
        ? 'Podrá invitar, quitar miembros y cambiar el nombre y la imagen. No podrá quitar a otros admins ni cerrar el círculo.'
        : 'Seguirá en el círculo como miembro.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: makeAdmin ? 'Hacer admin' : 'Quitar admin',
          onPress: () =>
            void run(async () => {
              await setCircleAdmin(id, m.user_id, makeAdmin);
              await queryClient.invalidateQueries({ queryKey: queryKeys.members(id) });
            }),
        },
      ],
    );
  }

  function onRemove(m: CircleMember) {
    const who = m.profile?.display_name ?? 'esta persona';
    Alert.alert(`¿Quitar a ${who}?`, 'Dejará de ver el círculo y su chat.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Quitar',
        style: 'destructive',
        onPress: () =>
          void run(async () => {
            await removeMember(id, m.user_id);
            await queryClient.invalidateQueries({ queryKey: queryKeys.members(id) });
          }),
      },
    ]);
  }

  async function onRename(next: string): Promise<string | null> {
    try {
      await renameCircle(id, next);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.circle(id) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.circles }),
      ]);
      return null;
    } catch (e) {
      return toUserMessage(e);
    }
  }

  function onDelete() {
    Alert.alert(`¿Eliminar «${name}»?`, 'Se borra para todos, con su chat. No se puede deshacer.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () =>
          void run(async () => {
            await deleteCircle(id);
            await queryClient.invalidateQueries({ queryKey: queryKeys.circles });
            router.back();
          }),
      },
    ]);
  }

  function onLeave() {
    if (!members.data) return;
    Alert.alert('¿Salir del círculo?', leaveConsequence(members.data, me), [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Salir',
        style: 'destructive',
        onPress: async () => {
          setLeaving(true);
          setError(null);
          try {
            await leaveCircle(id);
            await queryClient.invalidateQueries({ queryKey: queryKeys.circles });
            await queryClient.invalidateQueries({ queryKey: familyKey });
            router.back();
          } catch (e) {
            setError(toUserMessage(e));
            setLeaving(false);
          }
        },
      },
    ]);
  }

  const loadError = circle.error ?? members.error;
  const all = members.data ?? [];
  // Me first, then admins, then by join date.
  const ordered = [...all].sort(
    (a, b) =>
      Number(b.user_id === me) - Number(a.user_id === me) ||
      Number(b.role === 'admin') - Number(a.role === 'admin') ||
      a.joined_at.localeCompare(b.joined_at),
  );
  const filtered = filterMembers(ordered, query);
  const visible = showAll || query ? filtered : filtered.slice(0, PREVIEW);

  const memberActions: SheetAction[] = selected
    ? [
        {
          id: 'profile',
          label: 'Ver perfil',
          icon: 'person-circle-outline',
          onPress: () =>
            router.push({ pathname: '/people/[id]', params: { id: selected.user_id } }),
        },
        {
          id: 'message',
          label: 'Enviar mensaje',
          icon: 'chatbubble-outline',
          onPress: () => void onMessage(selected.user_id),
        },
        ...(myRole === 'guardian' && roles[selected.user_id] === 'child'
          ? [
              {
                id: 'day',
                label: 'Ver su día',
                icon: 'footsteps-outline' as const,
                onPress: () =>
                  router.push({
                    pathname: '/day',
                    params: {
                      user: selected.user_id,
                      name: selected.profile?.display_name ?? '',
                      days: '30',
                    },
                  }),
              },
            ]
          : []),
        ...(isOwner && !isFamily
          ? [
              {
                id: 'admin',
                label: selected.role === 'admin' ? 'Quitar como admin' : 'Hacer admin',
                icon:
                  selected.role === 'admin'
                    ? ('shield-outline' as const)
                    : ('shield-checkmark-outline' as const),
                onPress: () => onToggleAdmin(selected),
              },
            ]
          : []),
        ...(isOwner || (isAdmin && selected.role !== 'admin' && selected.user_id !== ownerId)
          ? [
              {
                id: 'remove',
                label: 'Quitar del círculo',
                icon: 'person-remove-outline' as const,
                danger: true,
                onPress: () => onRemove(selected),
              },
            ]
          : []),
      ]
    : [];

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.flex, { backgroundColor: t.colors.background }]}
    >
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {circle.data && members.data ? (
          <CircleHero
            id={id}
            name={name}
            family={isFamily}
            emblem={circle.data.emblem}
            onEditEmblem={
              isAdmin
                ? () => router.push({ pathname: '/circles/emblem', params: { id } })
                : undefined
            }
            members={ordered}
            onMap={onMap}
            onChat={() => void onChat()}
            chatBusy={chatBusy}
          />
        ) : loadError ? null : (
          <CircleHeroSkeleton />
        )}

        {loadError ? (
          circle.data && members.data ? (
            <ErrorText>{toUserMessage(loadError)}</ErrorText>
          ) : (
            <ErrorState
              error={loadError}
              onRetry={() => Promise.all([circle.refetch(), members.refetch()])}
            />
          )
        ) : null}

        {members.data ? (
          <StatsRow
            stats={[
              { icon: 'people-circle', label: 'Miembros', value: String(all.length) },
              {
                icon: paused ? 'pause-circle' : 'radio',
                label: 'Tu ubicación',
                value: paused ? 'En pausa' : 'Visible',
                tone: paused ? t.colors.warn : t.colors.ok,
                onPress: () => router.push('/pause'),
              },
              {
                icon: 'calendar-outline',
                label: 'Creado',
                value: createdLabel(circle.data?.created_at) ?? '—',
              },
            ]}
          />
        ) : null}

        <ErrorText>{error}</ErrorText>

        {isAdmin ? (
          invite.isPending ? (
            <Skeleton width="100%" height={120} rounded={24} />
          ) : (
            <InviteCard
              code={code}
              expiry={expiry}
              title={inviteTitle}
              busy={inviteBusy}
              disabled={!online}
              onCreate={() => void onCreateInvite()}
              onShare={() => void onShare()}
              onRevoke={onRevoke}
            />
          )
        ) : null}

        {isAdmin && !isFamily ? (
          <SettingsCard>
            <SettingsRow
              icon="heart-outline"
              title="Invitar amigos"
              subtitle="Entran cuando aceptan"
              onPress={() => router.push({ pathname: '/circles/invite-friends', params: { id } })}
            />
          </SettingsCard>
        ) : null}

        {members.data ? (
          <SettingsSection title="Miembros" icon="people-outline">
            {all.length > SEARCH_FROM ? (
              <Field
                label="Buscar"
                icon="search"
                placeholder="Nombre"
                value={query}
                onChangeText={setQuery}
              />
            ) : null}
            <SettingsCard>
              {visible.map((m, i) => (
                <View key={m.user_id}>
                  {i > 0 ? <RowDivider /> : null}
                  <MemberItem
                    member={m}
                    isMe={m.user_id === me}
                    owner={m.user_id === ownerId}
                    badge={isFamily ? roleLabel(roles[m.user_id]) : null}
                    onPress={m.user_id === me ? undefined : () => setSelected(m)}
                  />
                </View>
              ))}
              {visible.length === 0 ? (
                <Text tone="muted" align="center" style={styles.empty}>
                  Nadie con ese nombre
                </Text>
              ) : null}
            </SettingsCard>
            {!showAll && !query && filtered.length > PREVIEW ? (
              <Button
                label={`Ver todos (${filtered.length})`}
                variant="ghost"
                size="sm"
                onPress={() => setShowAll(true)}
              />
            ) : null}
            {all.length === 1 ? (
              <Text variant="caption" tone="muted" style={styles.hint}>
                {isAdmin ? 'Aún estás solo. Crea un código para invitar.' : 'Aún estás solo.'}
              </Text>
            ) : null}
          </SettingsSection>
        ) : loadError ? null : (
          <Skeleton width="100%" height={140} rounded={24} />
        )}

        {members.data ? (
          isFamily ? (
            <CirclePrivacy
              onMore={() => router.push(restrictedHere ? '/family/info' : '/settings/privacy')}
              title={restrictedHere ? 'Tus tutores ven tu ubicación' : 'Círculo familiar'}
              body={
                restrictedHere
                  ? 'Toca para ver qué pueden ver.'
                  : 'Los tutores ven a los menores; los menores saben qué ven.'
              }
            />
          ) : (
            <CirclePrivacy onMore={() => router.push('/settings/privacy')} />
          )
        ) : null}

        {members.data ? (
          <SettingsSection title="Configuración" icon="settings-outline">
            <SettingsCard>
              {isAdmin ? (
                <>
                  <SettingsRow
                    icon="create-outline"
                    title="Cambiar nombre"
                    onPress={online ? () => setRenaming(true) : undefined}
                  />
                  <RowDivider />
                  <SettingsRow
                    icon="image-outline"
                    title="Cambiar imagen"
                    onPress={() => router.push({ pathname: '/circles/emblem', params: { id } })}
                  />
                  <RowDivider />
                </>
              ) : null}
              {circle.data && circle.data.created_by !== me ? (
                <>
                  <SettingsRow
                    icon="flag-outline"
                    title="Reportar círculo"
                    onPress={() =>
                      router.push({
                        pathname: '/report',
                        params: { circle: id, name: circle.data.name },
                      })
                    }
                  />
                  <RowDivider />
                </>
              ) : null}
              {isFamily && myRole === 'guardian' ? (
                <>
                  <SettingsRow
                    icon="time-outline"
                    title="Solicitudes de pausa"
                    subtitle="Aprueba o rechaza las pausas que piden los menores"
                    onPress={() => router.push('/family/requests')}
                  />
                  <RowDivider />
                </>
              ) : null}
              {restrictedHere ? (
                <>
                  <SettingsRow
                    icon="eye-outline"
                    title="Qué ven tus tutores"
                    onPress={() => router.push('/family/info')}
                  />
                  <RowDivider />
                  <SettingsRow
                    icon="hand-left-outline"
                    title="Pedir una pausa"
                    subtitle="Tus tutores deciden las pausas"
                    onPress={() => router.push('/pause')}
                  />
                </>
              ) : (
                <SettingsRow
                  icon="exit-outline"
                  tone="danger"
                  title="Salir del círculo"
                  onPress={leaving || !online ? undefined : onLeave}
                />
              )}
              {isOwner ? (
                <>
                  <RowDivider />
                  <SettingsRow
                    icon="trash-outline"
                    tone="danger"
                    title="Eliminar círculo"
                    subtitle="Para todos los miembros"
                    onPress={online ? onDelete : undefined}
                  />
                </>
              ) : null}
            </SettingsCard>
          </SettingsSection>
        ) : null}
      </ScrollView>

      <ActionSheet
        visible={selected !== null}
        header={
          selected ? (
            <View style={styles.sheetHead}>
              <Avatar
                name={selected.profile?.display_name ?? '?'}
                url={selected.profile?.avatar_url ?? null}
                emoji={selected.profile?.avatar_emoji}
                color={selected.profile?.color ?? t.colors.primary}
                size={44}
              />
              <View style={styles.flex}>
                <Text variant="bodyStrong" numberOfLines={1}>
                  {selected.profile?.display_name ?? 'Persona'}
                </Text>
                <Text variant="caption" tone="muted">
                  {isFamily && roles[selected.user_id]
                    ? roleLabel(roles[selected.user_id])
                    : selected.user_id === ownerId
                      ? 'Creador'
                      : selected.role === 'admin'
                        ? 'Administrador'
                        : 'Miembro'}
                </Text>
              </View>
            </View>
          ) : null
        }
        actions={memberActions}
        onClose={() => setSelected(null)}
      />
      <ActionSheet
        visible={rolePicker}
        header={
          <View style={styles.sheetText}>
            <Text variant="subheading">¿A quién invitas?</Text>
            <Text variant="body" tone="muted">
              El código sirve una vez y solo para una persona de esa edad.
            </Text>
          </View>
        }
        actions={[
          {
            id: 'child',
            label: 'A un menor de edad',
            icon: 'happy-outline',
            onPress: () => void onCreateInvite('child'),
          },
          {
            id: 'guardian',
            label: 'A otro tutor (adulto)',
            icon: 'person-add-outline',
            onPress: () => void onCreateInvite('guardian'),
          },
          { id: 'cancel', label: 'Cancelar', icon: 'close', onPress: () => undefined },
        ]}
        onClose={() => setRolePicker(false)}
      />
      <RenameSheet
        visible={renaming}
        name={name}
        onSave={onRename}
        onClose={() => setRenaming(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: spacing.sm },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  empty: { padding: spacing.md },
  sheetText: { gap: 4, paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  hint: { paddingHorizontal: 2 },
  sheetHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.sm,
  },
});
