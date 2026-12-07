import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Share, StyleSheet, Text, View } from 'react-native';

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
import { Avatar, Body, Button, ErrorText, Loading, Screen, Title } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';

export default function CircleDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useUserId();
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
      <Title>{circle.data.name}</Title>
      <Body muted>
        {members.data.length === 1 ? '1 persona' : `${members.data.length} personas`}
      </Body>

      {members.data.map((m) => {
        const name = m.profile?.display_name ?? 'Persona';
        return (
          <View key={m.user_id} style={styles.member}>
            <Avatar
              name={name}
              url={m.profile?.avatar_url ?? null}
              color={m.profile?.color ?? colors.primary}
            />
            <View style={styles.memberText}>
              <Text style={styles.memberName}>
                {name}
                {m.user_id === me ? ' (tú)' : ''}
              </Text>
              {m.role === 'admin' ? (
                <Text style={styles.memberRole}>Administra el círculo</Text>
              ) : null}
            </View>
            {isAdmin && m.user_id !== me ? (
              <Button
                label="Quitar"
                variant="secondary"
                onPress={() => onRemove(m.user_id, name)}
              />
            ) : null}
          </View>
        );
      })}

      <ErrorText>{error}</ErrorText>
      {isAdmin ? (
        <>
          <Button label="Invitar con un código" onPress={onInvite} loading={busy} />
          {code ? (
            <Body>
              Código: <Text style={styles.code}>{formatInviteCode(code)}</Text> (caduca en 48 horas,
              sirve una vez)
            </Body>
          ) : null}
        </>
      ) : null}
      <Button label="Salir del círculo" variant="danger" onPress={onLeave} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  member: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  memberText: { flex: 1 },
  memberName: { fontSize: 17, fontWeight: '600', color: colors.text },
  memberRole: { fontSize: 14, color: colors.muted },
  code: { fontWeight: '700', letterSpacing: 2 },
});
