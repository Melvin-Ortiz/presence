import { Stack, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/session';
import { useConversations } from '@/features/chat/hooks';
import { chatTime, conversationTitle } from '@/features/chat/model';
import { PeopleSkeleton } from '@/features/chat/people-ui';
import { requestPreview, splitRequests } from '@/features/chat/requests';
import { FootNote, ListCard, PersonRow } from '@/features/friends/ui';
import { colorFor } from '@/features/profile/colors';
import { EmptyState, ErrorState, Screen, Text } from '@/ui/components';
import { HeaderArt, IdentityHeader, useIdentityHeaderOptions } from '@/ui/IdentityHeader';
import { spacing } from '@/ui/theme';

/**
 * Message requests: people who are neither friends nor circle mates and wrote to me (my
 * message policy is "everyone"). Nothing is marked read until I open one, and opening it does
 * not accept it: the chat shows Aceptar / Eliminar / Bloquear.
 */
export default function MessageRequests() {
  const headerOptions = useIdentityHeaderOptions();
  const myId = useUserId();
  const list = useConversations();
  const { requests } = splitRequests(list.data ?? [], myId);

  return (
    <Screen>
      <Stack.Screen options={{ title: '', ...headerOptions }} />
      <IdentityHeader
        art={<HeaderArt name="headerChats" />}
        bleed={spacing.lg}
        style={styles.header}
      >
        <View style={styles.heroText}>
          <Text variant="title" accessibilityRole="header" numberOfLines={1}>
            Solicitudes
          </Text>
          <Text tone="muted" numberOfLines={1}>
            Gente que aún no conoces.
          </Text>
        </View>
      </IdentityHeader>

      {list.isPending ? (
        <PeopleSkeleton rows={3} />
      ) : list.error && !list.data ? (
        <ErrorState error={list.error} onRetry={() => list.refetch()} />
      ) : requests.length === 0 ? (
        <EmptyState
          illustration="emptyChats"
          title="No hay solicitudes"
          body="Aquí llegan los mensajes de gente nueva."
        />
      ) : (
        <>
          <ListCard>
            {requests.map((c, i) => {
              const name = conversationTitle(c);
              const time = c.last_message_at ? chatTime(c.last_message_at) : null;
              return (
                <PersonRow
                  key={c.id}
                  first={i === 0}
                  person={{
                    user_id: c.request_by ?? c.id,
                    display_name: name,
                    avatar_url: null,
                    avatar_emoji: null,
                    color: colorFor(c.member_ids.join()),
                  }}
                  subtitle={requestPreview(c)}
                  hint="Abre el mensaje. No avisa que lo leíste."
                  right={
                    time ? (
                      <Text variant="caption" tone="subtle">
                        {time}
                      </Text>
                    ) : null
                  }
                  onPress={() => router.push({ pathname: '/chats/[id]', params: { id: c.id } })}
                />
              );
            })}
          </ListCard>
          <FootNote>No saben si viste su mensaje hasta que respondes.</FootNote>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { marginTop: -spacing.lg },
  heroText: { gap: spacing.xs, maxWidth: '58%' },
});
