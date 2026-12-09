import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, TextInput, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { chatKeys, fetchCircleMates, openDirectChat } from '@/features/chat/api';
import { foldText } from '@/features/chat/model';
import { colorFor } from '@/features/profile/colors';
import { toUserMessage } from '@/lib/errors';
import {
  Avatar,
  Divider,
  EmptyState,
  ErrorState,
  ErrorText,
  Icon,
  ListRow,
  Loading,
  Screen,
  Section,
} from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { fontFamily, radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

/** Start a chat: a group, or a direct chat with anyone from my circles. */
export default function NewChat() {
  const t = useTheme();
  const myId = useUserId();
  const queryClient = useQueryClient();
  const mates = useQuery({
    queryKey: ['circle-mates', myId],
    queryFn: () => fetchCircleMates(myId),
  });
  const [query, setQuery] = useState('');
  const [opening, setOpening] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (mates.isPending) return <Loading />;

  const people = [...(mates.data ?? [])].sort((a, b) =>
    a.display_name.localeCompare(b.display_name, 'es'),
  );
  const q = foldText(query.trim());
  const shown = q ? people.filter((m) => foldText(m.display_name).includes(q)) : people;

  async function open(userId: string) {
    setOpening(userId);
    setError(null);
    try {
      const id = await openDirectChat(userId);
      await queryClient.invalidateQueries({ queryKey: chatKeys.list });
      router.replace({ pathname: '/chats/[id]', params: { id } });
    } catch (e) {
      setError(toUserMessage(e));
      setOpening(null);
    }
  }

  return (
    <Screen>
      <Section>
        <ListRow
          icon="people-outline"
          title="Nuevo grupo"
          subtitle="Varias personas a la vez"
          onPress={() => {
            haptics.tap();
            router.replace('/chats/new-group');
          }}
        />
      </Section>
      {people.length > 5 ? (
        <View style={[styles.search, { backgroundColor: t.colors.surfaceAlt }]}>
          <Icon name="search" size={18} color={t.colors.subtle} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar personas"
            placeholderTextColor={t.colors.subtle}
            selectionColor={t.colors.primary}
            accessibilityLabel="Buscar personas"
            style={[styles.searchInput, { color: t.colors.text }]}
          />
        </View>
      ) : null}
      <ErrorText>{error}</ErrorText>
      {mates.error && !mates.data ? (
        <ErrorState error={mates.error} onRetry={() => mates.refetch()} />
      ) : people.length === 0 ? (
        <EmptyState
          icon="people-outline"
          illustration="emptyGroupPeople"
          title="Aún no compartes círculo con nadie"
          body="Invita a alguien a un círculo y podrás escribirle aquí."
        />
      ) : (
        <Section title="Personas de tus círculos" footer="Toca a alguien para abrir su chat.">
          {shown.map((m, i) => (
            <View key={m.user_id}>
              {i > 0 ? <Divider inset={64} /> : null}
              <ListRow
                left={
                  <Avatar name={m.display_name} url={null} color={colorFor(m.user_id)} size={40} />
                }
                title={m.display_name}
                chevron={false}
                right={
                  opening === m.user_id ? (
                    <ActivityIndicator color={t.colors.primary} />
                  ) : (
                    <Icon name="chatbubble-outline" size={18} color={t.colors.subtle} />
                  )
                }
                onPress={opening ? undefined : () => void open(m.user_id)}
              />
            </View>
          ))}
        </Section>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 46,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
  },
  searchInput: { flex: 1, fontFamily: fontFamily.regular, fontSize: 16, paddingVertical: 10 },
});
