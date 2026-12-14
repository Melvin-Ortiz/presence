import { useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUserId } from '@/features/auth/session';
import { chatKeys, markRead } from '@/features/chat/api';
import { useConversations } from '@/features/chat/hooks';
import {
  arrangeChats,
  MAX_PINNED,
  toggleArchive,
  togglePin,
  useChatPrefs,
} from '@/features/chat/list-prefs';
import {
  chatTime,
  conversationTitle,
  filterConversations,
  previewText,
  type ChatFilter,
  type ConversationRow,
} from '@/features/chat/model';
import { splitRequests } from '@/features/chat/requests';
import { colorFor } from '@/features/profile/colors';
import { toUserMessage } from '@/lib/errors';
import { ActionSheet, type SheetAction } from '@/ui/ActionSheet';
import { mix } from '@/ui/color';
import {
  Avatar,
  EmptyState,
  ErrorState,
  ErrorText,
  GlyphIcon,
  Icon,
  type IconName,
  Skeleton,
  Text,
} from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { fontFamily, radius, spacing } from '@/ui/theme';
import { Raised, surfaceBase } from '@/ui/depth';
import { useTheme } from '@/ui/ThemeProvider';

/** Circle and group chats get a gradient tile in their own color; direct chats the person. */
function ChatAvatar({ c, title }: { c: ConversationRow; title: string }) {
  const t = useTheme();
  if (c.kind === 'direct') {
    return <Avatar name={title} url={null} color={colorFor(c.member_ids.join())} size={52} />;
  }
  const base = colorFor(c.id);
  return (
    <View>
      <LinearGradient
        colors={[mix(base, '#FFFFFF', 0.25), mix(base, '#000000', 0.15)]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.groupIcon}
      >
        <Icon name={c.kind === 'circle' ? 'people' : 'chatbubbles'} size={22} color="#FFFFFF" />
      </LinearGradient>
      {c.kind === 'circle' ? (
        <View style={[styles.kindDot, { backgroundColor: t.colors.surface }]}>
          <Icon name="location" size={11} color={t.colors.primary} />
        </View>
      ) : null}
    </View>
  );
}

const FILTERS: { id: ChatFilter; label: string; a11y: string }[] = [
  { id: 'all', label: 'Todos', a11y: 'Todos los chats' },
  { id: 'unread', label: 'Sin leer', a11y: 'Sin leer' },
  { id: 'circles', label: 'Círculos', a11y: 'Chats de círculos' },
  { id: 'groups', label: 'Personas', a11y: 'Personas y grupos' },
];

/** Equal-width segmented control: every filter visible at once, no sideways scrolling. */
function Segments({
  value,
  unread,
  onChange,
}: {
  value: ChatFilter;
  unread: number;
  onChange: (f: ChatFilter) => void;
}) {
  const t = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={[styles.segments, { backgroundColor: t.colors.surfaceAlt }]}
    >
      {FILTERS.map((f) => {
        const on = value === f.id;
        return (
          <Pressable
            key={f.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            accessibilityLabel={f.id === 'unread' && unread > 0 ? `${f.a11y}, ${unread}` : f.a11y}
            onPress={() => {
              haptics.tap();
              onChange(f.id);
            }}
            style={styles.segmentSlot}
          >
            <Raised radius={radius.md - 3} base={on ? surfaceBase(t) : null} edge={2}>
              <View style={[styles.segment, on && { backgroundColor: t.colors.surface }]}>
                <Text
                  variant="caption"
                  numberOfLines={1}
                  color={on ? t.colors.text : t.colors.muted}
                  style={styles.bold}
                >
                  {f.label}
                </Text>
                {f.id === 'unread' && unread > 0 ? (
                  <View style={[styles.segmentCount, { backgroundColor: t.colors.primary }]}>
                    <Text variant="caption" color={t.colors.onPrimary} style={styles.countText}>
                      {unread > 9 ? '9+' : String(unread)}
                    </Text>
                  </View>
                ) : null}
              </View>
            </Raised>
          </Pressable>
        );
      })}
    </View>
  );
}

function previewIcon(c: ConversationRow): IconName | null {
  if (c.last_kind === 'location') return 'location';
  if (c.last_kind === 'image') return 'image';
  if (c.last_kind === 'video') return 'videocam';
  if (c.last_kind === 'file') return 'document-text';
  if (c.last_kind === 'sticker') return 'happy';
  return null;
}

function ChatRow({
  c,
  myId,
  pinned,
  first,
  onLongPress,
}: {
  c: ConversationRow;
  myId: string;
  pinned: boolean;
  first: boolean;
  onLongPress: () => void;
}) {
  const t = useTheme();
  const title = conversationTitle(c);
  const unread = c.unread_count > 0;
  const preview = previewText(c, myId).replace('📷 ', '');
  const time = c.last_message_at ? chatTime(c.last_message_at) : '';
  const kindIcon = previewIcon(c);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Mantén pulsado para fijar, archivar o marcar como leído"
      accessibilityLabel={[
        title,
        pinned ? 'fijado' : null,
        unread ? `${c.unread_count} sin leer` : null,
        preview,
        time,
      ]
        .filter(Boolean)
        .join('. ')}
      onPress={() => {
        haptics.tap();
        router.push({ pathname: '/chats/[id]', params: { id: c.id } });
      }}
      onLongPress={() => {
        haptics.impact();
        onLongPress();
      }}
      delayLongPress={300}
      style={({ pressed }) => [
        styles.row,
        !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.colors.divider },
        pressed && { backgroundColor: t.colors.surfaceAlt },
      ]}
    >
      <ChatAvatar c={c} title={title} />
      <View style={styles.body}>
        <View style={styles.line}>
          <Text variant="bodyStrong" numberOfLines={1} style={styles.shrink}>
            {title}
          </Text>
          <Text
            variant="caption"
            color={unread ? t.colors.primary : t.colors.subtle}
            style={[styles.time, unread && styles.bold]}
          >
            {time}
          </Text>
        </View>
        <View style={styles.line}>
          {kindIcon ? (
            <Icon
              name={kindIcon}
              size={14}
              color={unread ? t.colors.text : t.colors.subtle}
              plain
            />
          ) : null}
          <Text
            variant="caption"
            numberOfLines={1}
            color={unread ? t.colors.text : t.colors.muted}
            style={[styles.shrink, styles.preview, unread && styles.medium]}
          >
            {preview}
          </Text>
          <View style={styles.trailing}>
            {pinned ? <Icon name="pin" size={14} color={t.colors.subtle} /> : null}
            {unread ? (
              <View style={[styles.count, { backgroundColor: t.colors.primary }]}>
                <Text variant="caption" color={t.colors.onPrimary} style={styles.countText}>
                  {c.unread_count > 99 ? '99+' : String(c.unread_count)}
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>
    </Pressable>
  );
}

function Group({ title, children }: { title?: string; children: React.ReactNode }) {
  const t = useTheme();
  return (
    <Animated.View layout={LinearTransition.duration(200)} style={styles.group}>
      {title ? (
        <Text variant="overline" tone="subtle" style={styles.groupTitle}>
          {title}
        </Text>
      ) : null}
      <View
        style={[styles.card, { backgroundColor: t.colors.surface, borderColor: t.colors.border }]}
      >
        {children}
      </View>
    </Animated.View>
  );
}

export default function Conversations() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const headerOptions = useIdentityHeaderOptions();
  const myId = useUserId();
  const queryClient = useQueryClient();
  const list = useConversations();
  const [prefs, setPrefs] = useChatPrefs();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ChatFilter>('all');
  const [showArchived, setShowArchived] = useState(false);
  const [menuFor, setMenuFor] = useState<ConversationRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Message requests wait in their own inbox, out of the list (and out of the unread count).
  const { requests, chats: data } = splitRequests(list.data ?? [], myId);
  const unreadTotal = data.filter(
    (c) => c.unread_count > 0 && !prefs.archived.includes(c.id),
  ).length;
  const shown = filterConversations(data, query, filter, conversationTitle);
  const arranged = arrangeChats(shown, prefs);
  const allArchived = arrangeChats(data, prefs).archived;
  const archivedUnread = allArchived.filter((c) => c.unread_count > 0).length;
  const searching = query.trim().length > 0;

  function menuActions(c: ConversationRow): SheetAction[] {
    const pinned = prefs.pinned.includes(c.id);
    const archived = prefs.archived.includes(c.id);
    return [
      ...(c.unread_count > 0
        ? [
            {
              id: 'read',
              label: 'Marcar como leído',
              icon: 'checkmark-done' as IconName,
              onPress: () => {
                markRead(c.id, myId)
                  .then(() => queryClient.invalidateQueries({ queryKey: chatKeys.list }))
                  .catch((e) => setError(toUserMessage(e)));
              },
            },
          ]
        : []),
      ...(archived
        ? []
        : [
            {
              id: 'pin',
              label: pinned ? 'Dejar de fijar' : 'Fijar arriba',
              hint: pinned ? undefined : `Hasta ${MAX_PINNED} chats fijados`,
              icon: (pinned ? 'pin-outline' : 'pin') as IconName,
              onPress: () => {
                const next = togglePin(prefs, c.id);
                if (!next) {
                  Alert.alert('Ya tienes 3 chats fijados', 'Deja de fijar uno para fijar este.');
                  return;
                }
                haptics.success();
                setPrefs(next);
              },
            },
          ]),
      {
        id: 'archive',
        label: archived ? 'Sacar del archivo' : 'Archivar',
        hint: archived ? undefined : 'Se oculta de la lista; los mensajes siguen llegando',
        icon: archived ? 'arrow-undo-outline' : 'archive-outline',
        onPress: () => {
          haptics.success();
          setPrefs(toggleArchive(prefs, c.id));
        },
      },
      {
        id: 'open',
        label: 'Abrir chat',
        icon: 'chatbubble-ellipses-outline',
        onPress: () => router.push({ pathname: '/chats/[id]', params: { id: c.id } }),
      },
    ];
  }

  const row = (c: ConversationRow, i: number) => (
    <ChatRow
      key={c.id}
      c={c}
      myId={myId}
      first={i === 0}
      pinned={prefs.pinned.includes(c.id)}
      onLongPress={() => setMenuFor(c)}
    />
  );

  const body = () => {
    if (list.isPending)
      return (
        <View style={styles.skeletons}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={styles.skeletonRow}>
              <Skeleton width={52} height={52} rounded={26} />
              <View style={styles.flex}>
                <Skeleton width="55%" />
                <View style={styles.gap} />
                <Skeleton width="80%" height={12} />
              </View>
            </View>
          ))}
        </View>
      );
    if (list.error && !list.data)
      return (
        <ErrorState
          error={list.error}
          onRetry={() => list.refetch()}
          secondary={{
            label: 'Nuevo chat',
            icon: 'create-outline',
            onPress: () => router.push('/chats/new'),
          }}
        />
      );
    // The archive keeps its own empty state even when there are no chats at all.
    if (showArchived)
      return allArchived.length === 0 ? (
        <EmptyState
          illustration="emptyArchive"
          title="Nada archivado"
          body="Mantén pulsado un chat para archivarlo."
        />
      ) : (
        <Group>{allArchived.map(row)}</Group>
      );
    if (data.length === 0)
      return (
        <EmptyState
          illustration="emptyChats"
          title="Aún no tienes chats"
          body="Cada círculo tiene su chat. Toca «Nuevo chat» para escribir a alguien."
        />
      );
    if (arranged.pinned.length + arranged.recent.length === 0 && !allArchived.length)
      return (
        <EmptyState
          illustration="emptySearch"
          title="Sin resultados"
          body={searching ? `Nada coincide con «${query.trim()}».` : 'No hay chats en este filtro.'}
        />
      );
    return (
      <>
        {arranged.pinned.length > 0 ? (
          <Group title="Fijados">{arranged.pinned.map(row)}</Group>
        ) : null}
        {arranged.recent.length > 0 ? (
          <Group title={arranged.pinned.length > 0 ? 'Recientes' : undefined}>
            {arranged.recent.map(row)}
          </Group>
        ) : arranged.pinned.length === 0 ? (
          <EmptyState
            illustration="emptySearch"
            title="Sin resultados"
            body={
              searching ? `Nada coincide con «${query.trim()}».` : 'No hay chats en este filtro.'
            }
          />
        ) : null}
        {searching && arranged.archived.length > 0 ? (
          <Group title="En archivados">{arranged.archived.map(row)}</Group>
        ) : null}
      </>
    );
  };

  return (
    <View style={[styles.flex, { backgroundColor: t.colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 96 }]}
        keyboardShouldPersistTaps="handled"
      >
        {showArchived ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver a todos los chats"
            onPress={() => {
              haptics.tap();
              setShowArchived(false);
            }}
            style={styles.archivedHead}
          >
            <Icon name="chevron-back" size={20} color={t.colors.primary} />
            <Text variant="subheading">Archivados</Text>
            <Text variant="caption" tone="subtle" style={styles.time}>
              {`${allArchived.length} ${allArchived.length === 1 ? 'chat' : 'chats'}`}
            </Text>
          </Pressable>
        ) : (
          <>
            <Stack.Screen options={{ title: '', ...headerOptions }} />
            <IdentityHeader
              art={<HeaderArt name="headerChats" />}
              bleed={spacing.md}
              style={styles.header}
            >
              <View style={styles.heroText}>
                <Text variant="title" accessibilityRole="header">
                  Chats
                </Text>
                <Text tone="muted">
                  {unreadTotal > 0
                    ? unreadTotal === 1
                      ? '1 sin leer'
                      : `${unreadTotal} sin leer`
                    : list.data
                      ? 'Todo al día.'
                      : ' '}
                </Text>
              </View>
            </IdentityHeader>
            <View style={[styles.search, { backgroundColor: t.colors.surfaceAlt }]}>
              <Icon name="search" size={18} color={t.colors.subtle} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Buscar chats y mensajes"
                placeholderTextColor={t.colors.subtle}
                accessibilityLabel="Buscar chats"
                returnKeyType="search"
                style={[styles.searchInput, { color: t.colors.text }]}
              />
              {query ? (
                <Pressable
                  accessibilityLabel="Borrar búsqueda"
                  hitSlop={10}
                  onPress={() => setQuery('')}
                >
                  <Icon name="close-circle" size={18} color={t.colors.subtle} />
                </Pressable>
              ) : null}
            </View>
            <Segments value={filter} unread={unreadTotal} onChange={setFilter} />
            {requests.length > 0 && !searching ? (
              <Animated.View entering={FadeIn.duration(160)}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Solicitudes de mensaje, ${requests.length}`}
                  onPress={() => {
                    haptics.tap();
                    router.push('/chats/requests');
                  }}
                  style={({ pressed }) => [
                    styles.archivedRow,
                    pressed && { backgroundColor: t.colors.surfaceAlt },
                  ]}
                >
                  <GlyphIcon
                    name="mail-unread-outline"
                    size={18}
                    color={t.colors.primary}
                    bg={t.colors.primarySoft}
                    style={styles.archivedIcon}
                  />
                  <Text variant="label" style={styles.flex} numberOfLines={1}>
                    Solicitudes de mensaje
                  </Text>
                  <Text variant="caption" color={t.colors.primary} style={styles.bold}>
                    {String(requests.length)}
                  </Text>
                  <Icon name="chevron-forward" size={16} color={t.colors.subtle} />
                </Pressable>
              </Animated.View>
            ) : null}
            {allArchived.length > 0 && !searching ? (
              <Animated.View entering={FadeIn.duration(160)}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Archivados, ${allArchived.length}${
                    archivedUnread ? `, ${archivedUnread} con mensajes nuevos` : ''
                  }`}
                  onPress={() => {
                    haptics.tap();
                    setShowArchived(true);
                  }}
                  style={({ pressed }) => [
                    styles.archivedRow,
                    pressed && { backgroundColor: t.colors.surfaceAlt },
                  ]}
                >
                  <GlyphIcon
                    name="archive-outline"
                    size={18}
                    color={t.colors.muted}
                    bg={t.colors.surfaceAlt}
                    style={styles.archivedIcon}
                  />
                  <Text variant="label" style={styles.flex}>
                    Archivados
                  </Text>
                  <Text
                    variant="caption"
                    color={archivedUnread ? t.colors.primary : t.colors.subtle}
                    style={archivedUnread ? styles.bold : undefined}
                  >
                    {String(allArchived.length)}
                  </Text>
                  <Icon name="chevron-forward" size={16} color={t.colors.subtle} />
                </Pressable>
              </Animated.View>
            ) : null}
          </>
        )}

        {error || (list.error && list.data) ? (
          <ErrorText>{error ?? toUserMessage(list.error)}</ErrorText>
        ) : null}
        {body()}
      </ScrollView>

      {/* With the error state on screen, «Nuevo chat» moves into it so nothing overlaps. */}
      {showArchived || (list.error && !list.data) ? null : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Nuevo chat"
          onPress={() => {
            haptics.impact();
            router.push('/chats/new');
          }}
          style={({ pressed }) => [
            styles.fab,
            { bottom: insets.bottom + spacing.lg },
            t.shadows.lg,
            pressed && styles.pressed,
          ]}
        >
          <LinearGradient
            colors={t.colors.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.fabInner}
          >
            <Icon name="create-outline" size={20} color="#FFFFFF" />
            <Text variant="label" color="#FFFFFF" style={styles.bold}>
              Nuevo chat
            </Text>
          </LinearGradient>
        </Pressable>
      )}

      <ActionSheet
        visible={!!menuFor}
        title={menuFor ? conversationTitle(menuFor) : undefined}
        subtitle={menuFor ? previewText(menuFor, myId) : undefined}
        actions={menuFor ? menuActions(menuFor) : []}
        onClose={() => setMenuFor(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  bold: { fontFamily: fontFamily.semibold },
  medium: { fontFamily: fontFamily.medium },
  gap: { height: 6 },
  content: { padding: spacing.md, gap: spacing.md },
  header: { marginTop: -spacing.md, marginBottom: -spacing.sm },
  heroText: { gap: spacing.xs, maxWidth: '58%' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 46,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    fontFamily: fontFamily.regular,
    fontSize: 16,
    paddingVertical: 10,
  },
  segments: { flexDirection: 'row', padding: 3, borderRadius: radius.md, gap: 2 },
  segmentSlot: { flex: 1 },
  segment: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: 36,
    paddingHorizontal: 4,
    borderRadius: radius.md - 3,
  },
  segmentCount: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  countText: { fontFamily: fontFamily.semibold, fontSize: 11, lineHeight: 14 },
  archivedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    minHeight: 48,
    paddingHorizontal: spacing.sm,
    marginVertical: -spacing.xs,
    borderRadius: radius.md,
  },
  archivedIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  archivedHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 40 },
  group: { gap: spacing.sm },
  groupTitle: { paddingHorizontal: spacing.xs },
  skeletons: { gap: spacing.md },
  skeletonRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 4 },
  card: { borderRadius: radius.xl, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    minHeight: 76,
  },
  body: { flex: 1, gap: 3 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  time: { marginLeft: 'auto' },
  preview: { lineHeight: 18 },
  trailing: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 6 },
  count: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  groupIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kindDot: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: { position: 'absolute', right: spacing.lg, borderRadius: radius.pill },
  fabInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
  },
  pressed: { opacity: 0.9, transform: [{ scale: 0.97 }] },
});
