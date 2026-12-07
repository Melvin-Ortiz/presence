import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { chatKeys, createGroup, fetchCircleMates } from '@/features/chat/api';
import { colorFor } from '@/features/profile/colors';
import { toUserMessage } from '@/lib/errors';
import {
  Avatar,
  Button,
  Divider,
  EmptyState,
  ErrorText,
  Field,
  Icon,
  Loading,
  Screen,
  Section,
  Text,
} from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

export default function NewGroup() {
  const t = useTheme();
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

  const people = mates.data ?? [];

  return (
    <Screen>
      <Field
        label="Nombre del grupo"
        icon="chatbubbles-outline"
        placeholder="Plan del sábado"
        value={title}
        onChangeText={setTitle}
        maxLength={60}
      />
      {people.length === 0 ? (
        <EmptyState
          icon="people-outline"
          title="Aún no compartes círculo con nadie"
          body="Los grupos se forman con personas de tus círculos."
        />
      ) : (
        <Section
          title={`Personas · ${picked.length} elegidas`}
          footer="Solo aparecen personas de tus círculos."
        >
          {people.map((m, i) => {
            const on = picked.includes(m.user_id);
            return (
              <View key={m.user_id}>
                {i > 0 ? <Divider inset={72} /> : null}
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={m.display_name}
                  onPress={() => {
                    haptics.tap();
                    setPicked((p) => (on ? p.filter((x) => x !== m.user_id) : [...p, m.user_id]));
                  }}
                  style={({ pressed }) => [
                    styles.option,
                    pressed && { backgroundColor: t.colors.surfaceAlt },
                  ]}
                >
                  <Avatar name={m.display_name} url={null} color={colorFor(m.user_id)} />
                  <Text variant="label" style={styles.flex}>
                    {m.display_name}
                  </Text>
                  <View
                    style={[
                      styles.check,
                      on
                        ? { backgroundColor: t.colors.primary, borderColor: t.colors.primary }
                        : { borderColor: t.colors.border },
                    ]}
                  >
                    {on ? <Icon name="checkmark" size={16} color={t.colors.onPrimary} /> : null}
                  </View>
                </Pressable>
              </View>
            );
          })}
        </Section>
      )}
      <ErrorText>{error}</ErrorText>
      <Button label="Crear grupo" icon="checkmark" onPress={onCreate} loading={busy} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md - 4,
    minHeight: 60,
    paddingHorizontal: spacing.md,
  },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
