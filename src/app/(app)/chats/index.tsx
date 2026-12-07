import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { useConversations } from '@/features/chat/hooks';
import { conversationTitle, previewText } from '@/features/chat/model';
import { toUserMessage } from '@/lib/errors';
import { formatAgo } from '@/location/time';
import { Body, Button, ErrorText, Loading, Screen } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';

export default function Conversations() {
  const myId = useUserId();
  const list = useConversations();

  if (list.isPending) return <Loading />;

  return (
    <Screen>
      {list.error ? <ErrorText>{toUserMessage(list.error)}</ErrorText> : null}
      {list.data?.length === 0 ? (
        <Body muted>
          Aún no tienes chats. Cada círculo tiene su chat, y desde el mapa puedes tocar a alguien y
          elegir “Escribir”.
        </Body>
      ) : null}
      {list.data?.map((c) => {
        const title = conversationTitle(c);
        const unread = c.unread_count > 0;
        return (
          <Pressable
            key={c.id}
            accessibilityRole="button"
            accessibilityLabel={`${title}. ${unread ? `${c.unread_count} sin leer. ` : ''}${previewText(c, myId)}`}
            onPress={() => router.push({ pathname: '/chats/[id]', params: { id: c.id } })}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
          >
            <View style={styles.rowText}>
              <Text style={[styles.title, unread && styles.bold]} numberOfLines={1}>
                {title}
              </Text>
              <Text style={[styles.preview, unread && styles.bold]} numberOfLines={1}>
                {previewText(c, myId)}
              </Text>
            </View>
            <View style={styles.meta}>
              {c.last_message_at ? (
                <Text style={styles.time}>{formatAgo(c.last_message_at)}</Text>
              ) : null}
              {unread ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{c.unread_count}</Text>
                </View>
              ) : null}
            </View>
          </Pressable>
        );
      })}
      <Button
        label="Nuevo grupo"
        variant="secondary"
        onPress={() => router.push('/chats/new-group')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  pressed: { opacity: 0.7 },
  rowText: { flex: 1, gap: spacing.xs },
  title: { fontSize: 17, color: colors.text },
  preview: { fontSize: 15, color: colors.muted },
  bold: { fontWeight: '700', color: colors.text },
  meta: { alignItems: 'flex-end', gap: spacing.xs },
  time: { fontSize: 13, color: colors.muted },
  badge: {
    minWidth: 24,
    height: 24,
    borderRadius: 12,
    paddingHorizontal: 6,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: colors.onPrimary, fontWeight: '700' },
});
