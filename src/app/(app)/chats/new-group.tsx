import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { chatKeys, createGroup, fetchChatPeople, fetchConversations } from '@/features/chat/api';
import { circleChatFor, circleFilters, filterMates } from '@/features/chat/people';
import { MateAvatar, MateListRow, NoMatch, PeopleSkeleton } from '@/features/chat/people-ui';
import { toUserMessage } from '@/lib/errors';
import {
  Button,
  EmptyState,
  ErrorState,
  ErrorText,
  Field,
  GlyphIcon,
  Icon,
  Screen,
  Text,
} from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { FilterChips, SearchField } from '@/ui/SearchField';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const ALL = 'all';
/** Name ideas the person can tap instead of typing; they can still edit the result. */
const IDEAS = ['Plan del sábado 🎉', 'Viaje ✈️', 'Cumpleaños 🎂', 'Compras 🛒', 'Estudio 📚'];

export default function NewGroup() {
  const t = useTheme();
  const myId = useUserId();
  const headerOptions = useIdentityHeaderOptions();
  const queryClient = useQueryClient();
  const mates = useQuery({
    queryKey: ['chat-people', myId],
    queryFn: () => fetchChatPeople(myId),
  });
  const conversations = useQuery({ queryKey: chatKeys.list, queryFn: fetchConversations });
  const [title, setTitle] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [circle, setCircle] = useState<string>(ALL);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const people = useMemo(() => mates.data ?? [], [mates.data]);
  const circles = useMemo(() => circleFilters(people), [people]);
  const shown = filterMates(people, query, circle === ALL ? null : circle);
  const pickedMates = picked
    .map((id) => people.find((m) => m.user_id === id))
    .filter((m): m is NonNullable<typeof m> => !!m);
  const sameAsCircle = circleChatFor(picked, people, conversations.data);
  const circleName = circles.find((c) => c.id === circle)?.name;
  const inCircle = circle === ALL ? [] : shown.map((m) => m.user_id);
  const allInCircle = inCircle.length > 0 && inCircle.every((id) => picked.includes(id));

  const missing = !title.trim()
    ? 'Ponle un nombre al grupo.'
    : picked.length === 0
      ? 'Elige al menos una persona.'
      : null;

  const toggle = (id: string) => {
    haptics.tap();
    setError(null);
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };

  function toggleCircle() {
    haptics.tap();
    setError(null);
    setPicked((p) =>
      allInCircle ? p.filter((id) => !inCircle.includes(id)) : [...new Set([...p, ...inCircle])],
    );
  }

  async function onCreate() {
    if (missing) return setError(missing);
    setBusy(true);
    setError(null);
    try {
      const id = await createGroup(title.trim(), picked);
      haptics.success();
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
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <IdentityHeader
        art={<HeaderArt name="headerNewGroup" />}
        bleed={spacing.lg}
        style={styles.header}
      >
        <View style={styles.heroText}>
          <Text variant="title" accessibilityRole="header">
            Nuevo grupo
          </Text>
          <Text tone="muted">Un chat para varios.</Text>
        </View>
      </IdentityHeader>

      <View style={styles.block}>
        <Field
          label="Nombre del grupo"
          icon="chatbubbles-outline"
          placeholder="Plan del sábado"
          value={title}
          onChangeText={(v) => {
            setTitle(v);
            setError(null);
          }}
          maxLength={60}
          returnKeyType="done"
          hint={`${title.trim().length}/60`}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.ideasScroll}
          contentContainerStyle={styles.ideas}
          accessibilityLabel="Ideas de nombre"
        >
          {IDEAS.map((idea) => {
            const on = title === idea;
            return (
              <Pressable
                key={idea}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => {
                  haptics.tap();
                  setTitle(idea);
                  setError(null);
                }}
                style={({ pressed }) => [
                  styles.idea,
                  on
                    ? { backgroundColor: t.colors.primarySoft, borderColor: t.colors.primary }
                    : { backgroundColor: t.colors.surface, borderColor: t.colors.border },
                  pressed && styles.pressed,
                ]}
              >
                <Text variant="label" tone={on ? 'primary' : undefined}>
                  {idea}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {mates.isPending ? (
        <PeopleSkeleton />
      ) : mates.error && !mates.data ? (
        <ErrorState error={mates.error} onRetry={() => mates.refetch()} />
      ) : people.length === 0 ? (
        <EmptyState
          illustration="emptyGroupPeople"
          title="Aún no hay nadie aquí"
          body="Los grupos se arman con personas de tus círculos."
        />
      ) : (
        <>
          <View
            style={[
              styles.tray,
              { backgroundColor: t.colors.surface, borderColor: t.colors.border },
            ]}
          >
            <View style={styles.trayHead}>
              <Text variant="overline" tone="subtle">
                {picked.length === 0 ? 'En el grupo' : `En el grupo · ${picked.length + 1} contigo`}
              </Text>
              {picked.length > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => {
                    haptics.tap();
                    setPicked([]);
                  }}
                >
                  <Text variant="label" tone="primary">
                    Quitar todo
                  </Text>
                </Pressable>
              ) : null}
            </View>
            {pickedMates.length === 0 ? (
              <View style={styles.trayEmpty}>
                <GlyphIcon
                  name="person-add-outline"
                  size={18}
                  color={t.colors.primary}
                  bg={t.colors.primarySoft}
                  style={styles.trayIcon}
                />
                <Text tone="muted" style={styles.flex}>
                  Toca a quien quieras sumar.
                </Text>
              </View>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.trayList}
                accessibilityLabel="Personas elegidas"
              >
                {pickedMates.map((m) => (
                  <Pressable
                    key={m.user_id}
                    accessibilityRole="button"
                    accessibilityLabel={`Quitar a ${m.display_name}`}
                    onPress={() => toggle(m.user_id)}
                    style={({ pressed }) => [styles.trayItem, pressed && styles.pressed]}
                  >
                    <View>
                      <MateAvatar mate={m} size={52} ring />
                      <View
                        style={[
                          styles.remove,
                          { backgroundColor: t.colors.text, borderColor: t.colors.surface },
                        ]}
                      >
                        <Icon name="close" size={11} color={t.colors.background} />
                      </View>
                    </View>
                    <Text variant="caption" numberOfLines={1} style={styles.trayName}>
                      {m.display_name.split(' ')[0]}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}
          </View>

          {sameAsCircle ? (
            <View
              style={[
                styles.notice,
                { backgroundColor: t.colors.primarySoft, borderColor: t.colors.primary },
              ]}
            >
              <Icon name="information-circle" size={20} color={t.colors.primary} />
              <View style={styles.flex}>
                <Text variant="label">{`Es todo el círculo ${sameAsCircle.circle_name ?? ''}`}</Text>
                <Text variant="caption" tone="muted">
                  Ese círculo ya tiene su chat.
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => {
                  haptics.tap();
                  router.replace({ pathname: '/chats/[id]', params: { id: sameAsCircle.id } });
                }}
              >
                <Text variant="label" tone="primary">
                  Abrir
                </Text>
              </Pressable>
            </View>
          ) : null}

          <SearchField
            value={query}
            onChange={setQuery}
            placeholder="Buscar por nombre"
            label="Buscar personas"
          />
          {circles.length > 1 ? (
            <FilterChips
              label="Filtrar por círculo"
              value={circle}
              onChange={setCircle}
              options={[
                { value: ALL, label: 'Todos', count: people.length },
                ...circles.map((c) => ({ value: c.id, label: c.name, count: c.count })),
              ]}
            />
          ) : null}

          <View style={styles.block}>
            <View style={styles.listHead}>
              <Text variant="overline" tone="subtle" style={styles.flex}>
                {circleName ?? (query.trim() ? 'Resultados' : 'Tus círculos')}
              </Text>
              {inCircle.length > 1 ? (
                <Pressable accessibilityRole="button" hitSlop={8} onPress={toggleCircle}>
                  <Text variant="label" tone="primary">
                    {allInCircle ? 'Quitar a todos' : `Sumar a los ${inCircle.length}`}
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <View
              style={[
                styles.card,
                { backgroundColor: t.colors.surface, borderColor: t.colors.border },
              ]}
            >
              {shown.length === 0 ? <NoMatch query={query} /> : null}
              {shown.map((m, i) => {
                const on = picked.includes(m.user_id);
                return (
                  <MateListRow
                    key={m.user_id}
                    mate={m}
                    first={i === 0}
                    role="checkbox"
                    checked={on}
                    onPress={() => toggle(m.user_id)}
                    right={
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
                    }
                  />
                );
              })}
            </View>
          </View>

          <ErrorText>{error}</ErrorText>
          <View style={styles.cta}>
            <Button
              label={picked.length > 0 ? `Crear grupo de ${picked.length + 1}` : 'Crear grupo'}
              icon="checkmark"
              pill
              onPress={onCreate}
              loading={busy}
              disabled={!!missing}
            />
            <Text variant="caption" tone="subtle" align="center">
              {missing ?? 'Solo ustedes verán los mensajes.'}
            </Text>
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: 0.75 },
  header: { marginTop: -spacing.lg },
  heroText: { gap: spacing.xs, maxWidth: '58%' },
  block: { gap: spacing.sm },
  ideasScroll: { marginHorizontal: -spacing.lg, flexGrow: 0 },
  ideas: { gap: spacing.xs + 2, paddingHorizontal: spacing.lg },
  idea: {
    minHeight: 34,
    justifyContent: 'center',
    paddingHorizontal: spacing.md - 4,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tray: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  trayHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  trayEmpty: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  trayIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trayList: { gap: spacing.md, paddingTop: 4 },
  trayItem: { alignItems: 'center', width: 60, gap: 4 },
  trayName: { maxWidth: 60 },
  remove: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  listHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.xs },
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cta: { gap: spacing.sm, marginTop: spacing.xs },
});
