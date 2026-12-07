import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  AppState,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useUserId } from '@/features/auth/session';
import {
  chatKeys,
  leaveGroup,
  markRead,
  sendCurrentLocation,
  sendText,
  setMuted,
} from '@/features/chat/api';
import { useChat, useConversations } from '@/features/chat/hooks';
import { LocationBubble } from '@/features/chat/LocationBubble';
import {
  conversationTitle,
  messageStatus,
  typingLabel,
  validateMessage,
  type Message,
} from '@/features/chat/model';
import { fetchProfile } from '@/features/profile/api';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { clockTime } from '@/features/map/model';
import { ErrorText, Loading } from '@/ui/components';
import { colors, spacing } from '@/ui/theme';

const READ_HEARTBEAT_MS = 20_000; // keeps "chat open" fresh so notify-message skips us

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const myId = useUserId();
  const profile = useQuery({
    queryKey: queryKeys.profile(myId),
    queryFn: () => fetchProfile(myId),
  });
  if (!id || profile.isPending) return <Loading />;
  return <Chat conversationId={id} myId={myId} myName={profile.data?.display_name ?? ''} />;
}

function Chat({
  conversationId,
  myId,
  myName,
}: {
  conversationId: string;
  myId: string;
  myName: string;
}) {
  const queryClient = useQueryClient();
  const chat = useChat(conversationId, myId, myName);
  const list = useConversations();
  const conversation = list.data?.find((c) => c.id === conversationId);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState<'text' | 'location' | null>(null);

  const memberData = chat.members.data;
  const members = useMemo(() => memberData ?? [], [memberData]);
  const me = members.find((m) => m.user_id === myId);
  const names = useMemo(
    () => new Map(members.map((m) => [m.user_id, m.profile?.display_name ?? 'Alguien'])),
    [members],
  );
  const newest = chat.messages.data?.[0]?.id;

  // Mark read on open, on every new message, and periodically while visible.
  useEffect(() => {
    const read = () => {
      if (AppState.currentState !== 'active') return;
      markRead(conversationId, myId)
        .then(() => queryClient.invalidateQueries({ queryKey: chatKeys.list }))
        .catch(() => undefined);
    };
    read();
    const timer = setInterval(read, READ_HEARTBEAT_MS);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && read());
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [conversationId, myId, newest, queryClient]);

  async function onSend() {
    const invalid = validateMessage(draft);
    if (invalid) return setError(invalid);
    setSending('text');
    setError(null);
    try {
      chat.addLocal(await sendText(conversationId, myId, draft));
      setDraft('');
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setSending(null);
    }
  }

  async function onShareLocation() {
    setSending('location');
    setError(null);
    try {
      chat.addLocal(await sendCurrentLocation(conversationId, myId));
    } catch (e) {
      setError(
        e instanceof Error && e.message === 'location_permission_missing'
          ? 'Para compartir tu ubicación, activa el permiso en Ajustes > Estado de permisos.'
          : toUserMessage(e),
      );
    } finally {
      setSending(null);
    }
  }

  async function onToggleMute() {
    if (!me) return;
    await setMuted(conversationId, myId, !me.muted).catch((e) => setError(toUserMessage(e)));
    await queryClient.invalidateQueries({ queryKey: chatKeys.members(conversationId) });
  }

  async function onLeave() {
    try {
      await leaveGroup(conversationId);
      await queryClient.invalidateQueries({ queryKey: chatKeys.list });
      router.back();
    } catch (e) {
      setError(toUserMessage(e));
    }
  }

  const title = conversation ? conversationTitle(conversation) : 'Chat';
  const onlineNames = chat.online.map((u) => names.get(u)).filter(Boolean);
  const subtitle =
    typingLabel(chat.typingNames) ??
    (onlineNames.length > 0 ? `En línea: ${onlineNames.join(', ')}` : null);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom', 'left', 'right']}>
      <Stack.Screen
        options={{
          title,
          headerRight: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={me?.muted ? 'Activar avisos de este chat' : 'Silenciar este chat'}
              onPress={onToggleMute}
              hitSlop={12}
            >
              <Text style={styles.headerAction}>{me?.muted ? 'Activar avisos' : 'Silenciar'}</Text>
            </Pressable>
          ),
        }}
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        {subtitle ? (
          <Text style={styles.subtitle} accessibilityLiveRegion="polite">
            {subtitle}
          </Text>
        ) : null}
        {chat.messages.isPending ? (
          <Loading />
        ) : (
          <FlatList
            inverted
            data={chat.messages.data ?? []}
            keyExtractor={(m) => m.id}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <Bubble
                message={item}
                mine={item.sender_id === myId}
                senderName={names.get(item.sender_id) ?? 'Alguien'}
                showName={conversation?.kind !== 'direct'}
                status={messageStatus(item, members, myId)}
              />
            )}
            ListFooterComponent={
              conversation?.kind === 'group' ? (
                <Pressable onPress={onLeave} accessibilityRole="button" style={styles.leave}>
                  <Text style={styles.leaveText}>Salir del grupo</Text>
                </Pressable>
              ) : undefined
            }
          />
        )}
        <ErrorText>
          {error ?? (chat.messages.error ? toUserMessage(chat.messages.error) : null)}
        </ErrorText>
        <View style={styles.composer}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Compartir mi ubicación ahora"
            onPress={onShareLocation}
            disabled={sending !== null}
            style={styles.iconButton}
          >
            <Text style={styles.iconText}>{sending === 'location' ? '…' : '📍'}</Text>
          </Pressable>
          <TextInput
            style={styles.input}
            value={draft}
            onChangeText={(t) => {
              setDraft(t);
              if (t.trim()) chat.sendTyping();
            }}
            placeholder="Escribe un mensaje"
            placeholderTextColor={colors.muted}
            multiline
            maxLength={4000}
            accessibilityLabel="Mensaje"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Enviar"
            onPress={onSend}
            disabled={sending !== null || !draft.trim()}
            style={[styles.send, (!draft.trim() || sending !== null) && styles.dimmed]}
          >
            <Text style={styles.sendText}>{sending === 'text' ? '…' : 'Enviar'}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Bubble({
  message,
  mine,
  senderName,
  showName,
  status,
}: {
  message: Message;
  mine: boolean;
  senderName: string;
  showName: boolean;
  status: 'sent' | 'read' | null;
}) {
  const statusText = status === 'read' ? 'Leído' : status === 'sent' ? 'Enviado' : '';
  const time = clockTime(message.created_at);
  const p = message.payload;
  return (
    <View
      style={[styles.bubbleRow, mine ? styles.right : styles.left]}
      accessible
      accessibilityLabel={`${mine ? 'Tú' : senderName}, ${time}${statusText ? `, ${statusText}` : ''}: ${
        message.kind === 'location' ? 'ubicación compartida' : (message.body ?? '')
      }`}
    >
      <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
        {showName && !mine ? <Text style={styles.sender}>{senderName}</Text> : null}
        {message.kind === 'location' && p?.lat != null && p?.lng != null ? (
          <LocationBubble lat={p.lat} lng={p.lng} accuracy={p.accuracy_m} label={senderName} />
        ) : (
          <Text style={[styles.body, mine && styles.bodyMine]}>{message.body}</Text>
        )}
        <Text style={[styles.meta, mine && styles.metaMine]}>
          {statusText ? `${time} · ${statusText}` : time}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  headerAction: { color: colors.primary, fontSize: 16, fontWeight: '600' },
  subtitle: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, color: colors.muted },
  list: { padding: spacing.md, gap: spacing.sm },
  bubbleRow: { flexDirection: 'row' },
  left: { justifyContent: 'flex-start' },
  right: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '80%', borderRadius: 16, padding: spacing.sm, gap: spacing.xs },
  mine: { backgroundColor: colors.primary },
  theirs: { backgroundColor: colors.surface },
  sender: { fontSize: 13, fontWeight: '700', color: colors.muted },
  body: { fontSize: 16, color: colors.text },
  bodyMine: { color: colors.onPrimary },
  meta: { fontSize: 12, color: colors.muted, alignSelf: 'flex-end' },
  metaMine: { color: colors.onPrimary },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    padding: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  iconText: { fontSize: 22 },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 140,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 22,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
    color: colors.text,
  },
  send: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: 22,
    backgroundColor: colors.primary,
  },
  sendText: { color: colors.onPrimary, fontWeight: '700', fontSize: 16 },
  dimmed: { opacity: 0.5 },
  leave: { padding: spacing.md, alignItems: 'center' },
  leaveText: { color: colors.danger, fontWeight: '600' },
});
