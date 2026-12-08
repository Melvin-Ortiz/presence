import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUserId } from '@/features/auth/session';
import { useConversations } from '@/features/chat/hooks';
import {
  chatTime,
  conversationTitle,
  filterConversations,
  previewText,
  type ChatFilter,
  type ConversationRow,
} from '@/features/chat/model';
import { colorFor } from '@/features/profile/colors';
import { toUserMessage } from '@/lib/errors';
import { mix } from '@/ui/color';
import { Avatar, EmptyState, ErrorText, Icon, Skeleton, Text } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { fontFamily, radius, spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

/** Circle and group chats get a gradient tile in their own color; direct chats the person. */
function ChatAvatar({ c, title }: { c: ConversationRow; title: string }) {
  const t = useTheme();
  if (c.kind === 'direct') {
    return <Avatar name={title} url={null} color={colorFor(c.member_ids.join())} size={54} ring />;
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
        <Icon name={c.kind === 'circle' ? 'people' : 'chatbubbles'} size={24} color="#FFFFFF" />
      </LinearGradient>
      {c.kind === 'circle' ? (
        <View style={[styles.kindDot, { backgroundColor: t.colors.surface }]}>
          <Icon name="location" size={12} color={t.colors.primary} />
        </View>
      ) : null}
    </View>
  );
}

const FILTERS: { id: ChatFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'unread', label: 'No leídos' },
  { id: 'circles', label: 'Círculos' },
  { id: 'groups', label: 'Personas y grupos' },
];

export default function Conversations() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const myId = useUserId();
  const list = useConversations();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ChatFilter>('all');
  const data = list.data ?? [];
  const unreadTotal = data.filter((c) => c.unread_count > 0).length;
  const shown = filterConversations(data, query, filter, conversationTitle);

  return (
    <View style={[styles.flex, { backgroundColor: t.colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 96 }]}
        keyboardShouldPersistTaps="handled"
      >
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
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
        >
          {FILTERS.map((f) => {
            const on = filter === f.id;
            return (
              <Pressable
                key={f.id}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => {
                  haptics.tap();
                  setFilter(f.id);
                }}
                style={[
                  styles.chip,
                  {
                    backgroundColor: on ? t.colors.primary : t.colors.surface,
                    borderColor: on ? t.colors.primary : t.colors.border,
                  },
                ]}
              >
                <Text variant="label" color={on ? t.colors.onPrimary : t.colors.text}>
                  {f.label}
                </Text>
                {f.id === 'unread' && unreadTotal > 0 ? (
                  <View
                    style={[
                      styles.chipCount,
                      { backgroundColor: on ? t.colors.onPrimary : t.colors.primary },
                    ]}
                  >
                    <Text
                      variant="caption"
                      color={on ? t.colors.primary : t.colors.onPrimary}
                      style={styles.bold}
                    >
                      {String(unreadTotal)}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>

        {list.error ? <ErrorText>{toUserMessage(list.error)}</ErrorText> : null}
        {list.isPending ? (
          <View style={styles.skeletons}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={styles.skeletonRow}>
                <Skeleton width={54} height={54} rounded={27} />
                <View style={styles.flex}>
                  <Skeleton width="55%" />
                  <View style={styles.gap} />
                  <Skeleton width="80%" height={12} />
                </View>
              </View>
            ))}
          </View>
        ) : data.length === 0 ? (
          <EmptyState
            icon="chatbubbles-outline"
            illustration="emptyChats"
            title="Aún no tienes chats"
            body="Cada círculo tiene su chat. Desde el mapa, toca a alguien y elige «Chat» para escribirle."
          />
        ) : shown.length === 0 ? (
          <EmptyState
            icon="search-outline"
            illustration="emptySearch"
            title="Sin resultados"
            body={query ? `Nada coincide con «${query.trim()}».` : 'No hay chats en este filtro.'}
          />
        ) : (
          <View
            style={[
              styles.card,
              { backgroundColor: t.colors.surface, borderColor: t.colors.border },
            ]}
          >
            {shown.map((c, i) => {
              const title = conversationTitle(c);
              const unread = c.unread_count > 0;
              const preview = previewText(c, myId);
              const time = c.last_message_at ? chatTime(c.last_message_at) : '';
              return (
                <Pressable
                  key={c.id}
                  accessibilityRole="button"
                  accessibilityLabel={[
                    title,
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
                  style={({ pressed }) => [
                    styles.row,
                    i > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: t.colors.divider,
                    },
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
                      <Text
                        variant="caption"
                        numberOfLines={2}
                        color={unread ? t.colors.text : t.colors.muted}
                        style={[styles.shrink, styles.preview, unread && styles.medium]}
                      >
                        {preview}
                      </Text>
                      {unread ? (
                        <View style={[styles.count, { backgroundColor: t.colors.primary }]}>
                          <Text variant="caption" color={t.colors.onPrimary} style={styles.bold}>
                            {c.unread_count > 99 ? '99+' : String(c.unread_count)}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Nuevo grupo"
        onPress={() => {
          haptics.impact();
          router.push('/chats/new-group');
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
            Nuevo grupo
          </Text>
        </LinearGradient>
      </Pressable>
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
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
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
  chips: { gap: spacing.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 36,
    paddingHorizontal: spacing.sm + 6,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  chipCount: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  skeletons: { gap: spacing.md },
  skeletonRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm + 4 },
  card: { borderRadius: radius.xl, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    minHeight: 78,
  },
  body: { flex: 1, gap: 3 },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  time: { marginLeft: 'auto' },
  preview: { lineHeight: 18 },
  count: {
    marginLeft: 'auto',
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  groupIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kindDot: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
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
