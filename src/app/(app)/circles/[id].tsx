import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, Share, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useUserId } from '@/features/auth/session';
import {
  createInvite,
  fetchActiveInvite,
  fetchCircle,
  fetchMembers,
  leaveCircle,
  removeMember,
} from '@/features/circles/api';
import {
  CircleSummary,
  CircleSummarySkeleton,
  InviteCard,
  MemberRow,
  PrivacyNote,
  SectionLink,
} from '@/features/circles/components';
import { formatInviteCode } from '@/features/circles/invite-code';
import { inviteExpiry, leaveConsequence } from '@/features/circles/presentation';
import {
  RowDivider,
  SettingsCard,
  SettingsRow,
  SettingsSection,
} from '@/features/settings/components';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { Button, ErrorText, Skeleton, Text } from '@/ui/components';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const inviteKey = (id: string) => ['circle-invite', id] as const;

export default function CircleDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useUserId();
  const t = useTheme();
  const queryClient = useQueryClient();
  const circle = useQuery({ queryKey: queryKeys.circle(id), queryFn: () => fetchCircle(id) });
  const members = useQuery({ queryKey: queryKeys.members(id), queryFn: () => fetchMembers(id) });
  const isAdmin = !!members.data?.some((m) => m.user_id === me && m.role === 'admin');
  const invite = useQuery({
    queryKey: inviteKey(id),
    queryFn: () => fetchActiveInvite(id),
    enabled: isAdmin,
    refetchInterval: 60_000, // the expiry text and a used code stay honest
  });
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [managing, setManaging] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const name = circle.data?.name ?? '';
  const code = invite.data?.code ?? null;
  const expiry = invite.data ? inviteExpiry(invite.data.expires_at) : null;

  async function onCreate() {
    if (creating) return;
    setCreating(true);
    setError(null);
    try {
      await createInvite(id);
      await queryClient.invalidateQueries({ queryKey: inviteKey(id) });
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setCreating(false);
    }
  }

  async function onShare() {
    if (!code) return;
    try {
      await Share.share({
        message: `Únete a mi círculo "${name}" en Presence con el código ${formatInviteCode(code)} (${expiry?.toLowerCase() ?? 'caduca en 48 horas'}, sirve una sola vez).`,
      });
    } catch (e) {
      setError(toUserMessage(e));
    }
  }

  function onLeave() {
    if (!members.data) return;
    Alert.alert('¿Salir de este círculo?', leaveConsequence(members.data, me), [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Salir del círculo',
        style: 'destructive',
        onPress: async () => {
          setLeaving(true);
          setError(null);
          try {
            await leaveCircle(id);
            await queryClient.invalidateQueries({ queryKey: queryKeys.circles });
            router.back();
          } catch (e) {
            setError(toUserMessage(e));
            setLeaving(false);
          }
        },
      },
    ]);
  }

  function onRemove(userId: string, who: string) {
    Alert.alert(
      `¿Quitar a ${who}?`,
      `${who} dejará de ver la ubicación del círculo y su chat. Podrás invitarle de nuevo con otro código.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Quitar',
          style: 'destructive',
          onPress: async () => {
            setError(null);
            try {
              await removeMember(id, userId);
              await queryClient.invalidateQueries({ queryKey: queryKeys.members(id) });
            } catch (e) {
              setError(toUserMessage(e));
            }
          },
        },
      ],
    );
  }

  const loadError = circle.error ?? members.error;
  const others = members.data?.filter((m) => m.user_id !== me).length ?? 0;

  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[styles.flex, { backgroundColor: t.colors.background }]}
    >
      <Stack.Screen options={{ title: name || 'Círculo' }} />
      <ScrollView contentContainerStyle={styles.content}>
        {loadError ? (
          <View style={styles.retry}>
            <ErrorText>{toUserMessage(loadError)}</ErrorText>
            <Button
              label="Reintentar"
              icon="refresh"
              variant="secondary"
              onPress={() => {
                void circle.refetch();
                void members.refetch();
              }}
            />
          </View>
        ) : null}

        {circle.data && members.data ? (
          <CircleSummary name={name} count={members.data.length} />
        ) : loadError ? null : (
          <CircleSummarySkeleton />
        )}

        {isAdmin ? (
          invite.isPending ? (
            <Skeleton width="100%" height={150} rounded={24} />
          ) : (
            <InviteCard
              code={code}
              expiry={expiry}
              creating={creating}
              onCreate={() => void onCreate()}
              onShare={() => void onShare()}
            />
          )
        ) : members.data ? (
          <Text variant="caption" tone="muted" align="center">
            Solo quien administra el círculo puede crear códigos de invitación.
          </Text>
        ) : null}

        {members.data ? (
          <View style={styles.section}>
            <View style={styles.sectionHead}>
              <Text variant="subheading" style={styles.flex} accessibilityRole="header">
                Miembros del círculo
              </Text>
              {isAdmin && others > 0 ? (
                <SectionLink
                  label={managing ? 'Listo' : 'Administrar'}
                  icon={managing ? 'checkmark' : 'chevron-forward'}
                  a11yLabel={managing ? 'Terminar de administrar' : 'Administrar miembros'}
                  onPress={() => setManaging((v) => !v)}
                />
              ) : null}
            </View>
            <SettingsCard>
              {members.data.map((m, i) => (
                <View key={m.user_id}>
                  {i > 0 ? <RowDivider /> : null}
                  <MemberRow
                    member={m}
                    isMe={m.user_id === me}
                    onRemove={
                      managing && m.user_id !== me
                        ? () => onRemove(m.user_id, m.profile?.display_name ?? 'esta persona')
                        : undefined
                    }
                  />
                </View>
              ))}
            </SettingsCard>
            {managing ? (
              <Text variant="caption" tone="muted" style={styles.hint}>
                Toca el icono rojo para quitar a alguien del círculo.
              </Text>
            ) : null}
          </View>
        ) : loadError ? null : (
          <Skeleton width="100%" height={76} rounded={24} />
        )}

        {members.data ? <PrivacyNote /> : null}

        <ErrorText>{error}</ErrorText>

        {members.data ? (
          <SettingsSection title="Salir" icon="exit-outline">
            <SettingsCard>
              <SettingsRow
                icon="exit-outline"
                tone="danger"
                title="Salir del círculo"
                subtitle="Dejarás de compartir tu ubicación con este círculo"
                hint="Pide confirmación antes de salir"
                onPress={leaving ? undefined : onLeave}
              />
            </SettingsCard>
          </SettingsSection>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    paddingHorizontal: spacing.md + 2,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },
  retry: { gap: spacing.sm },
  section: { gap: spacing.sm + 4 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 2,
  },
  hint: { paddingHorizontal: 2 },
});
