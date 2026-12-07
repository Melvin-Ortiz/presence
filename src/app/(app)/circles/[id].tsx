import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Share, StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import {
  createInvite,
  fetchCircle,
  fetchMembers,
  leaveCircle,
  removeMember,
} from '@/features/circles/api';
import { formatInviteCode } from '@/features/circles/invite-code';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import {
  Avatar,
  Badge,
  Button,
  Card,
  Divider,
  ErrorText,
  Icon,
  IconButton,
  ListRow,
  Loading,
  Screen,
  Section,
  Text,
  Title,
} from '@/ui/components';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

export default function CircleDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useUserId();
  const t = useTheme();
  const queryClient = useQueryClient();
  const circle = useQuery({ queryKey: queryKeys.circle(id), queryFn: () => fetchCircle(id) });
  const members = useQuery({ queryKey: queryKeys.members(id), queryFn: () => fetchMembers(id) });
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (circle.isPending || members.isPending) return <Loading />;
  if (circle.error || members.error) {
    return (
      <Screen>
        <ErrorText>{toUserMessage(circle.error ?? members.error)}</ErrorText>
      </Screen>
    );
  }

  const isAdmin = members.data.some((m) => m.user_id === me && m.role === 'admin');

  async function onInvite() {
    setBusy(true);
    setError(null);
    try {
      const newCode = await createInvite(id);
      setCode(newCode);
      await Share.share({
        message: `Únete a mi círculo "${circle.data?.name}" en Presence con el código ${formatInviteCode(newCode)} (caduca en 48 horas).`,
      });
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function onLeave() {
    Alert.alert(
      'Salir del círculo',
      'Dejarás de ver la ubicación de sus miembros y ellos dejarán de ver la tuya. También saldrás de su chat.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Salir',
          style: 'destructive',
          onPress: async () => {
            try {
              await leaveCircle(id);
              await queryClient.invalidateQueries({ queryKey: queryKeys.circles });
              router.back();
            } catch (e) {
              setError(toUserMessage(e));
            }
          },
        },
      ],
    );
  }

  function onRemove(userId: string, name: string) {
    Alert.alert('Quitar del círculo', `${name} dejará de ver la ubicación del círculo y su chat.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Quitar',
        style: 'destructive',
        onPress: async () => {
          try {
            await removeMember(id, userId);
            await queryClient.invalidateQueries({ queryKey: queryKeys.members(id) });
          } catch (e) {
            setError(toUserMessage(e));
          }
        },
      },
    ]);
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: circle.data.name }} />
      <View style={styles.header}>
        <View style={[styles.headerIcon, { backgroundColor: t.colors.primarySoft }]}>
          <Icon name="people" size={30} color={t.colors.primary} />
        </View>
        <Title>{circle.data.name}</Title>
        <Badge
          icon="person"
          label={members.data.length === 1 ? '1 persona' : `${members.data.length} personas`}
        />
      </View>

      {isAdmin ? (
        <Card>
          <Text variant="subheading">Invita a alguien</Text>
          <Text tone="muted" variant="caption">
            El código caduca en 48 horas y sirve una sola vez.
          </Text>
          {code ? (
            <View style={[styles.codeBox, { backgroundColor: t.colors.primarySoft }]}>
              <Text variant="title" tone="primary" style={styles.code} align="center">
                {formatInviteCode(code)}
              </Text>
            </View>
          ) : null}
          <Button
            label={code ? 'Compartir otro código' : 'Crear código de invitación'}
            icon="share-outline"
            onPress={onInvite}
            loading={busy}
          />
        </Card>
      ) : null}

      <Section title="Miembros">
        {members.data.map((m, i) => {
          const name = m.profile?.display_name ?? 'Persona';
          return (
            <View key={m.user_id}>
              {i > 0 ? <Divider inset={72} /> : null}
              <ListRow
                title={m.user_id === me ? `${name} (tú)` : name}
                subtitle={m.role === 'admin' ? 'Administra el círculo' : 'Miembro'}
                left={
                  <Avatar
                    name={name}
                    url={m.profile?.avatar_url ?? null}
                    emoji={m.profile?.avatar_emoji}
                    color={m.profile?.color ?? t.colors.primary}
                  />
                }
                right={
                  isAdmin && m.user_id !== me ? (
                    <IconButton
                      icon="person-remove-outline"
                      label={`Quitar a ${name}`}
                      tone="danger"
                      size={38}
                      onPress={() => onRemove(m.user_id, name)}
                    />
                  ) : undefined
                }
              />
            </View>
          );
        })}
      </Section>

      <ErrorText>{error}</ErrorText>
      <Button label="Salir del círculo" icon="exit-outline" variant="ghost" onPress={onLeave} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  headerIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeBox: { borderRadius: 12, paddingVertical: spacing.md },
  code: { letterSpacing: 4 },
});
