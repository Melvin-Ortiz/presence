import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { chatKeys, createGroup, fetchCircleMates } from '@/features/chat/api';
import { toUserMessage } from '@/lib/errors';
import { Body, Button, ErrorText, Field, Loading, Screen } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';

export default function NewGroup() {
  const myId = useUserId();
  const queryClient = useQueryClient();
  const mates = useQuery({
    queryKey: ['circle-mates', myId],
    queryFn: () => fetchCircleMates(myId),
  });
  const [title, setTitle] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (mates.isPending) return <Loading />;

  async function onCreate() {
    if (!title.trim()) return setError('Ponle un nombre al grupo.');
    if (picked.length === 0) return setError('Elige al menos una persona.');
    setBusy(true);
    setError(null);
    try {
      const id = await createGroup(title, picked);
      await queryClient.invalidateQueries({ queryKey: chatKeys.list });
      router.replace({ pathname: '/chats/[id]', params: { id } });
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Field label="Nombre del grupo" value={title} onChangeText={setTitle} maxLength={60} />
      <Body>Personas (solo de tus círculos)</Body>
      {mates.data?.length === 0 ? <Body muted>Aún no compartes círculo con nadie.</Body> : null}
      {mates.data?.map((m) => {
        const on = picked.includes(m.user_id);
        return (
          <Pressable
            key={m.user_id}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            accessibilityLabel={m.display_name}
            onPress={() =>
              setPicked((p) => (on ? p.filter((x) => x !== m.user_id) : [...p, m.user_id]))
            }
            style={[styles.option, on && styles.optionOn]}
          >
            <Text style={styles.optionText}>{`${on ? '✓ ' : ''}${m.display_name}`}</Text>
          </Pressable>
        );
      })}
      <ErrorText>{error}</ErrorText>
      <Button label="Crear grupo" onPress={onCreate} loading={busy} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  option: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionOn: { borderColor: colors.primary, backgroundColor: colors.surface },
  optionText: { fontSize: 16, color: colors.text },
});
