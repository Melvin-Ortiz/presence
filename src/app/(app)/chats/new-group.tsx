import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { chatKeys, createGroup, fetchCircleMates } from '@/features/chat/api';
import { foldText } from '@/features/chat/model';
import { colorFor } from '@/features/profile/colors';
import { toUserMessage } from '@/lib/errors';
import {
  Avatar,
  Button,
  Divider,
  EmptyState,
  ErrorState,
  ErrorText,
  Field,
  Icon,
  Loading,
  Screen,
  Section,
  Text,
} from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { radius, spacing } from '@/ui/theme';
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
  const [query, setQuery] = useState('');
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
  const q = foldText(query.trim());
  const shown = q ? people.filter((m) => foldText(m.display_name).includes(q)) : people;
  const nameOf = (id: string) => people.find((m) => m.user_id === id)?.display_name ?? '';
  const toggle = (id: string) => {
    haptics.tap();
    setError(null);
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };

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
      {mates.error && !mates.data ? (
        <ErrorState error={mates.error} onRetry={() => mates.refetch()} />
      ) : people.length === 0 ? (
        <EmptyState
          icon="people-outline"
          illustration="emptyGroupPeople"
          title="Aún no compartes círculo con nadie"
          body="Los grupos se forman con personas de tus círculos."
        />
      ) : (
        <>
          {picked.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chips}
              accessibilityLabel="Personas elegidas"
            >
              {picked.map((id) => (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityLabel={`Quitar a ${nameOf(id)}`}
                  onPress={() => toggle(id)}
                  style={({ pressed }) => [
                    styles.chip,
                    { backgroundColor: t.colors.primarySoft, borderColor: t.colors.primary },
                    pressed && styles.pressed,
                  ]}
                >
                  <Avatar name={nameOf(id)} url={null} color={colorFor(id)} size={24} />
                  <Text variant="label" tone="primary">
                    {nameOf(id).split(' ')[0]}
                  </Text>
                  <Icon name="close" size={14} color={t.colors.primary} />
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
          {people.length > 5 ? (
            <View
              style={[
                styles.search,
                { backgroundColor: t.colors.surfaceAlt, borderColor: t.colors.border },
              ]}
            >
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
          <Section
            title={`Personas · ${picked.length === 1 ? '1 elegida' : `${picked.length} elegidas`}`}
            footer="Solo aparecen personas de tus círculos."
          >
            {shown.length === 0 ? (
              <Text tone="muted" style={styles.none}>
                Nadie coincide con “{query.trim()}”.
              </Text>
            ) : null}
            {shown.map((m, i) => {
              const on = picked.includes(m.user_id);
              return (
                <View key={m.user_id}>
                  {i > 0 ? <Divider inset={76} /> : null}
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    accessibilityLabel={m.display_name}
                    onPress={() => toggle(m.user_id)}
                    style={({ pressed }) => [
                      styles.option,
                      pressed && { backgroundColor: t.colors.surfaceAlt },
                    ]}
                  >
                    <Avatar name={m.display_name} url={null} color={colorFor(m.user_id)} ring />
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
        </>
      )}
      <ErrorText>{error}</ErrorText>
      <Button
        label={picked.length > 0 ? `Crear grupo con ${picked.length + 1} personas` : 'Crear grupo'}
        icon="checkmark"
        onPress={onCreate}
        loading={busy}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.75 },
  chips: { gap: spacing.xs + 2, paddingVertical: 2 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 4,
    paddingRight: 10,
    minHeight: 34,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    minHeight: 46,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  searchInput: { flex: 1, fontSize: 16, paddingVertical: 10 },
  none: { padding: spacing.md },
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
