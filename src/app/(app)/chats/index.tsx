import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { useConversations } from '@/features/chat/hooks';
import { conversationTitle, previewText, type ConversationRow } from '@/features/chat/model';
import { colorFor } from '@/features/profile/colors';
import { toUserMessage } from '@/lib/errors';
import { formatAgo } from '@/location/time';
import {
  Avatar,
  Button,
  CountBadge,
  Divider,
  EmptyState,
  ErrorText,
  Icon,
  ListRow,
  Screen,
  Section,
  Skeleton,
  Text,
} from '@/ui/components';
import { spacing } from '@/ui/theme';
import { useTheme } from '@/ui/ThemeProvider';

function ChatAvatar({ c, title }: { c: ConversationRow; title: string }) {
  const t = useTheme();
  if (c.kind === 'direct')
    return <Avatar name={title} url={null} color={colorFor(c.member_ids.join())} />;
  return (
    <View style={[styles.groupIcon, { backgroundColor: colorFor(c.id) }]}>
      <Icon name={c.kind === 'circle' ? 'people' : 'chatbubbles'} color="#FFFFFF" />
      {c.kind === 'circle' ? (
        <View style={[styles.kindDot, { backgroundColor: t.colors.surface }]}>
          <Icon name="location" size={11} color={t.colors.primary} />
        </View>
      ) : null}
    </View>
  );
}

export default function Conversations() {
  const myId = useUserId();
  const list = useConversations();
  const data = list.data ?? [];

  return (
    <Screen>
      {list.error ? <ErrorText>{toUserMessage(list.error)}</ErrorText> : null}
      {list.isPending ? (
        <View style={styles.skeletons}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} width="100%" height={64} rounded={16} />
          ))}
        </View>
      ) : data.length === 0 ? (
        <EmptyState
          icon="chatbubbles-outline"
          title="Aún no tienes chats"
          body="Cada círculo tiene su chat, y desde el mapa puedes tocar a alguien y elegir “Escribir”."
        />
      ) : (
        <Section>
          {data.map((c, i) => {
            const title = conversationTitle(c);
            const unread = c.unread_count > 0;
            const preview = previewText(c, myId);
            return (
              <View key={c.id}>
                {i > 0 ? <Divider inset={72} /> : null}
                <ListRow
                  title={title}
                  subtitle={preview}
                  chevron={false}
                  left={<ChatAvatar c={c} title={title} />}
                  right={
                    <View style={styles.meta}>
                      {c.last_message_at ? (
                        <Text variant="caption" tone={unread ? 'primary' : 'subtle'}>
                          {formatAgo(c.last_message_at)}
                        </Text>
                      ) : null}
                      <CountBadge count={c.unread_count} />
                    </View>
                  }
                  onPress={() => router.push({ pathname: '/chats/[id]', params: { id: c.id } })}
                />
              </View>
            );
          })}
        </Section>
      )}
      <Button
        label="Nuevo grupo"
        icon="add-circle-outline"
        variant="secondary"
        onPress={() => router.push('/chats/new-group')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  skeletons: { gap: spacing.sm },
  meta: { alignItems: 'flex-end', gap: spacing.xs },
  groupIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kindDot: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
