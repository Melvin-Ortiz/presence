import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import {
  chatKeys,
  fetchCircleMates,
  fetchConversations,
  openDirectChat,
} from '@/features/chat/api';
import {
  circleFilters,
  directChats,
  filterMates,
  recentMates,
  type Mate,
} from '@/features/chat/people';
import { MateListRow, NoMatch, PeopleSkeleton, RecentStrip } from '@/features/chat/people-ui';
import { toUserMessage } from '@/lib/errors';
import { EmptyState, ErrorState, ErrorText, Icon, Screen, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { QuickAction, QuickActions } from '@/ui/QuickAction';
import { FilterChips, SearchField } from '@/ui/SearchField';
import { radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

const ALL = 'all';

/** Start a chat: a group, or a direct chat with anyone from my circles. */
export default function NewChat() {
  const t = useTheme();
  const myId = useUserId();
  const headerOptions = useIdentityHeaderOptions();
  const queryClient = useQueryClient();
  const mates = useQuery({
    queryKey: ['circle-mates', myId],
    queryFn: () => fetchCircleMates(myId),
  });
  // Usually already cached by the chat list; tells which chats exist and who I wrote to last.
  const conversations = useQuery({ queryKey: chatKeys.list, queryFn: fetchConversations });
  const [query, setQuery] = useState('');
  const [circle, setCircle] = useState<string>(ALL);
  const [opening, setOpening] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const people = useMemo(() => mates.data ?? [], [mates.data]);
  const chats = useMemo(() => directChats(conversations.data), [conversations.data]);
  const circles = useMemo(() => circleFilters(people), [people]);
  const recent = useMemo(() => recentMates(people, chats), [people, chats]);
  const shown = filterMates(people, query, circle === ALL ? null : circle);
  const browsing = !query.trim() && circle === ALL;
  const circleName = circles.find((c) => c.id === circle)?.name;

  async function open(m: Mate) {
    haptics.tap();
    setError(null);
    const existing = chats.get(m.user_id);
    if (existing) {
      router.replace({ pathname: '/chats/[id]', params: { id: existing.id } });
      return;
    }
    setOpening(m.user_id);
    try {
      const id = await openDirectChat(m.user_id);
      await queryClient.invalidateQueries({ queryKey: chatKeys.list });
      router.replace({ pathname: '/chats/[id]', params: { id } });
    } catch (e) {
      setError(toUserMessage(e));
      setOpening(null);
    }
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <IdentityHeader
        art={<HeaderArt name="headerNewChat" />}
        bleed={spacing.lg}
        style={styles.header}
      >
        <View style={styles.heroText}>
          <Text variant="title" accessibilityRole="header">
            Nuevo chat
          </Text>
          <Text tone="muted">Escríbele a tu gente.</Text>
          {people.length > 0 ? (
            <View style={[styles.countPill, { backgroundColor: t.colors.primarySoft }]}>
              <Text variant="label" tone="primary">
                {people.length === 1 ? '1 persona' : `${people.length} personas`}
              </Text>
            </View>
          ) : null}
        </View>
      </IdentityHeader>

      <QuickActions>
        <QuickAction
          art="newGroup"
          title="Nuevo grupo"
          body="Varias personas"
          primary
          onPress={() => router.replace('/chats/new-group')}
        />
        <QuickAction
          art="invite"
          title="Invitar"
          body="Suma a alguien"
          onPress={() => router.push('/circles')}
        />
      </QuickActions>

      {mates.isPending ? (
        <PeopleSkeleton />
      ) : mates.error && !mates.data ? (
        <ErrorState error={mates.error} onRetry={() => mates.refetch()} />
      ) : people.length === 0 ? (
        <EmptyState
          icon="people-outline"
          illustration="emptyGroupPeople"
          title="Aún no hay nadie aquí"
          body="Invita a alguien a un círculo y podrás escribirle."
        />
      ) : (
        <>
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

          {browsing && recent.length > 1 ? (
            <View style={styles.block}>
              <Text variant="overline" tone="subtle" style={styles.label}>
                Recientes
              </Text>
              <RecentStrip mates={recent} onPick={open} busyId={opening} />
            </View>
          ) : null}

          <ErrorText>{error}</ErrorText>

          <View style={styles.block}>
            <Text variant="overline" tone="subtle" style={styles.label}>
              {circleName ?? (query.trim() ? 'Resultados' : 'Tus círculos')}
            </Text>
            <View
              style={[
                styles.card,
                { backgroundColor: t.colors.surface, borderColor: t.colors.border },
              ]}
            >
              {shown.length === 0 ? <NoMatch query={query} /> : null}
              {shown.map((m, i) => {
                const existing = chats.get(m.user_id);
                return (
                  <MateListRow
                    key={m.user_id}
                    mate={m}
                    first={i === 0}
                    hint={existing ? 'Abre su chat' : 'Empieza un chat'}
                    onPress={opening ? undefined : () => void open(m)}
                    right={
                      opening === m.user_id ? (
                        <ActivityIndicator color={t.colors.primary} />
                      ) : (
                        <View
                          style={[
                            styles.action,
                            existing
                              ? { borderColor: t.colors.border }
                              : {
                                  backgroundColor: t.colors.primarySoft,
                                  borderColor: t.colors.primarySoft,
                                },
                          ]}
                        >
                          <Icon
                            name={existing ? 'chatbubbles-outline' : 'chatbubble-ellipses'}
                            size={18}
                            color={t.colors.primary}
                          />
                          {existing && existing.unread_count > 0 ? (
                            <View
                              style={[
                                styles.dot,
                                {
                                  backgroundColor: t.colors.primary,
                                  borderColor: t.colors.surface,
                                },
                              ]}
                            />
                          ) : null}
                        </View>
                      )
                    }
                  />
                );
              })}
            </View>
            <View style={styles.footer}>
              <Icon name="shield-checkmark-outline" size={14} color={t.colors.subtle} />
              <Text variant="caption" tone="subtle" style={styles.flex}>
                Solo ves a personas de tus círculos.
              </Text>
            </View>
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { marginTop: -spacing.lg },
  heroText: { gap: spacing.xs, maxWidth: '58%' },
  countPill: {
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  block: { gap: spacing.sm },
  label: { paddingHorizontal: spacing.xs },
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  action: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  dot: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 2,
  },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: spacing.xs },
});
