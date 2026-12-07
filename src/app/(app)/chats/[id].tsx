import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  FlatList,
  KeyboardAvoidingView,
  Alert,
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
  deleteMessage,
  leaveGroup,
  markRead,
  react,
  sendCurrentLocation,
  sendImage,
  sendText,
  setMuted,
  unreact,
} from '@/features/chat/api';
import { EmojiBar } from '@/features/chat/EmojiBar';
import { useChat, useConversations } from '@/features/chat/hooks';
import { ImageBubble } from '@/features/chat/ImageBubble';
import { LocationBubble } from '@/features/chat/LocationBubble';
import { MessageActions, type MessageAction } from '@/features/chat/MessageActions';
import {
  addReaction,
  conversationTitle,
  groupReactions,
  messageStatus,
  messageSummary,
  removeReaction,
  typingLabel,
  validateMessage,
  type Message,
  type ReactionGroup,
} from '@/features/chat/model';
import { ReactionChips } from '@/features/chat/ReactionChips';
import { fetchProfile } from '@/features/profile/api';
import { toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import { clockTime } from '@/features/map/model';
import { ErrorText, Icon, IconButton, Loading } from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { fontFamily, spacing } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/ThemeProvider';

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
  const styles = useStyles();
  const t = useTheme();
  const queryClient = useQueryClient();
  const chat = useChat(conversationId, myId, myName);
  const list = useConversations();
  const conversation = list.data?.find((c) => c.id === conversationId);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState<'text' | 'location' | 'image' | null>(null);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [actionFor, setActionFor] = useState<Message | null>(null);
  const [showEmojis, setShowEmojis] = useState(false);
  const [showAttach, setShowAttach] = useState(false);

  const memberData = chat.members.data;
  const members = useMemo(() => memberData ?? [], [memberData]);
  const me = members.find((m) => m.user_id === myId);
  const names = useMemo(
    () => new Map(members.map((m) => [m.user_id, m.profile?.display_name ?? 'Alguien'])),
    [members],
  );
  const newest = chat.messages.data?.[0]?.id;
  const byId = useMemo(
    () => new Map((chat.messages.data ?? []).map((m) => [m.id, m])),
    [chat.messages.data],
  );
  const reactionData = chat.reactions.data;
  const reactionGroups = useMemo(
    () => groupReactions(reactionData ?? [], myId, (u) => names.get(u) ?? 'Alguien'),
    [reactionData, myId, names],
  );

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
      chat.addLocal(await sendText(conversationId, myId, draft, replyTo?.id ?? null));
      setDraft('');
      setReplyTo(null);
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

  async function onPickImage() {
    setShowAttach(false);
    // The system photo picker needs no permission for images (expo-image-picker docs, SDK 58).
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
      exif: false,
    });
    if (result.canceled || !result.assets[0]) return;
    setSending('image');
    setError(null);
    try {
      chat.addLocal(await sendImage(conversationId, myId, result.assets[0], replyTo?.id ?? null));
      setReplyTo(null);
      haptics.success();
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setSending(null);
    }
  }

  async function onToggleReaction(message: Message, emoji: string, mine: boolean) {
    const r = { message_id: message.id, user_id: myId, emoji };
    // Optimistic: update now, undo if the server refuses.
    chat.setReactions((old) => (mine ? removeReaction(old, r) : addReaction(old, r)));
    try {
      if (mine) {
        await unreact(r);
        chat.announceUnreact(r);
      } else {
        await react(r);
      }
    } catch (e) {
      chat.setReactions((old) => (mine ? addReaction(old, r) : removeReaction(old, r)));
      setError(toUserMessage(e));
    }
  }

  async function onAction(message: Message, action: MessageAction) {
    setActionFor(null);
    if (action === 'reply') {
      setReplyTo(message);
      return;
    }
    if (action === 'copy') {
      await Clipboard.setStringAsync(message.body ?? '');
      haptics.success();
      return;
    }
    Alert.alert('¿Eliminar el mensaje?', 'Desaparecerá para todas las personas del chat.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          chat.removeLocal(message.id);
          deleteMessage(message).catch((e) => {
            setError(toUserMessage(e));
            void queryClient.invalidateQueries({ queryKey: chatKeys.messages(conversationId) });
          });
        },
      },
    ]);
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
            <IconButton
              icon={me?.muted ? 'notifications-off-outline' : 'notifications-outline'}
              label={me?.muted ? 'Activar avisos de este chat' : 'Silenciar este chat'}
              size={36}
              onPress={onToggleMute}
            />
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
            renderItem={({ item }) => {
              const quoted = item.reply_to ? byId.get(item.reply_to) : undefined;
              return (
                <Bubble
                  message={item}
                  mine={item.sender_id === myId}
                  senderName={names.get(item.sender_id) ?? 'Alguien'}
                  showName={conversation?.kind !== 'direct'}
                  status={messageStatus(item, members, myId)}
                  quote={
                    item.reply_to
                      ? {
                          name: quoted
                            ? quoted.sender_id === myId
                              ? 'Tú'
                              : (names.get(quoted.sender_id) ?? 'Alguien')
                            : '',
                          text: quoted ? messageSummary(quoted) : 'Mensaje anterior',
                        }
                      : null
                  }
                  reactions={reactionGroups.get(item.id) ?? []}
                  onLongPress={() => {
                    haptics.impact();
                    setActionFor(item);
                  }}
                  onToggleReaction={(emoji, mine) => void onToggleReaction(item, emoji, mine)}
                />
              );
            }}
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
        {replyTo ? (
          <View style={styles.replyBar}>
            <View style={styles.replyAccent} />
            <View style={styles.flex}>
              <Text style={styles.replyName}>
                Respondiendo a{' '}
                {replyTo.sender_id === myId ? 'ti' : (names.get(replyTo.sender_id) ?? 'Alguien')}
              </Text>
              <Text style={styles.replyText} numberOfLines={1}>
                {messageSummary(replyTo)}
              </Text>
            </View>
            <IconButton
              icon="close"
              label="Cancelar respuesta"
              size={36}
              onPress={() => setReplyTo(null)}
            />
          </View>
        ) : null}
        {showAttach ? (
          <View style={styles.attachRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                haptics.tap();
                void onPickImage();
              }}
              style={styles.attachChip}
            >
              <Icon name="image" size={20} color={t.colors.primary} />
              <Text style={styles.attachLabel}>Foto</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Compartir mi ubicación ahora"
              onPress={() => {
                haptics.tap();
                setShowAttach(false);
                void onShareLocation();
              }}
              style={styles.attachChip}
            >
              <Icon name="location" size={20} color={t.colors.primary} />
              <Text style={styles.attachLabel}>Mi ubicación</Text>
            </Pressable>
          </View>
        ) : null}
        {showEmojis ? <EmojiBar onPick={(e) => setDraft((d) => d + e)} /> : null}
        <View style={styles.composer}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={showAttach ? 'Cerrar adjuntos' : 'Adjuntar foto o ubicación'}
            accessibilityState={{ expanded: showAttach }}
            onPress={() => {
              haptics.tap();
              setShowAttach((v) => !v);
            }}
            disabled={sending !== null}
            style={styles.iconButton}
          >
            {sending === 'location' || sending === 'image' ? (
              <ActivityIndicator color={t.colors.primary} />
            ) : (
              <Icon
                name={showAttach ? 'close-circle' : 'add-circle'}
                size={30}
                color={t.colors.primary}
              />
            )}
          </Pressable>
          <View style={styles.inputWrap}>
            <TextInput
              style={styles.input}
              value={draft}
              onChangeText={(text) => {
                setDraft(text);
                if (text.trim()) chat.sendTyping();
              }}
              placeholder={replyTo ? 'Escribe tu respuesta' : 'Escribe un mensaje'}
              placeholderTextColor={t.colors.subtle}
              selectionColor={t.colors.primary}
              multiline
              maxLength={4000}
              accessibilityLabel="Mensaje"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={showEmojis ? 'Ocultar emojis' : 'Mostrar emojis'}
              accessibilityState={{ expanded: showEmojis }}
              onPress={() => {
                haptics.tap();
                setShowEmojis((v) => !v);
              }}
              hitSlop={6}
              style={styles.emojiToggle}
            >
              <Icon
                name={showEmojis ? 'happy' : 'happy-outline'}
                size={24}
                color={showEmojis ? t.colors.primary : t.colors.subtle}
              />
            </Pressable>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Enviar"
            onPress={() => {
              haptics.impact();
              void onSend();
            }}
            disabled={sending !== null || !draft.trim()}
            style={[styles.send, (!draft.trim() || sending !== null) && styles.dimmed]}
          >
            {sending === 'text' ? (
              <ActivityIndicator color={t.colors.onPrimary} />
            ) : (
              <Icon name="arrow-up" size={22} color={t.colors.onPrimary} />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
      <MessageActions
        message={actionFor}
        mine={actionFor?.sender_id === myId}
        myReactions={(actionFor ? (reactionGroups.get(actionFor.id) ?? []) : [])
          .filter((g) => g.mine)
          .map((g) => g.emoji)}
        onReact={(emoji) => {
          if (!actionFor) return;
          const mine = (reactionGroups.get(actionFor.id) ?? []).some(
            (g) => g.emoji === emoji && g.mine,
          );
          setActionFor(null);
          void onToggleReaction(actionFor, emoji, mine);
        }}
        onAction={(a) => actionFor && void onAction(actionFor, a)}
        onClose={() => setActionFor(null)}
      />
    </SafeAreaView>
  );
}

function Bubble({
  message,
  mine,
  senderName,
  showName,
  status,
  quote,
  reactions,
  onLongPress,
  onToggleReaction,
}: {
  message: Message;
  mine: boolean;
  senderName: string;
  showName: boolean;
  status: 'sent' | 'read' | null;
  quote: { name: string; text: string } | null;
  reactions: readonly ReactionGroup[];
  onLongPress: () => void;
  onToggleReaction: (emoji: string, mine: boolean) => void;
}) {
  const styles = useStyles();
  const statusText = status === 'read' ? 'Leído' : status === 'sent' ? 'Enviado' : '';
  const time = clockTime(message.created_at);
  const p = message.payload;
  const isImage = message.kind === 'image' && !!p?.path;
  return (
    <View style={styles.bubbleBlock}>
      <View style={[styles.bubbleRow, mine ? styles.right : styles.left]}>
        <Pressable
          onLongPress={onLongPress}
          delayLongPress={300}
          accessibilityRole="button"
          accessibilityHint="Mantén pulsado para reaccionar, responder o más opciones"
          accessibilityLabel={`${mine ? 'Tú' : senderName}, ${time}${
            statusText ? `, ${statusText}` : ''
          }${quote ? `, en respuesta a ${quote.text}` : ''}: ${messageSummary(message)}`}
          style={[
            styles.bubble,
            isImage && styles.imageBubble,
            mine ? [styles.mine, styles.mineTail] : [styles.theirs, styles.theirsTail],
          ]}
        >
          {showName && !mine ? <Text style={styles.sender}>{senderName}</Text> : null}
          {quote ? (
            <View style={[styles.quote, mine && styles.quoteMine]}>
              {quote.name ? (
                <Text style={[styles.quoteName, mine && styles.bodyMine]}>{quote.name}</Text>
              ) : null}
              <Text style={[styles.quoteText, mine && styles.bodyMine]} numberOfLines={2}>
                {quote.text}
              </Text>
            </View>
          ) : null}
          {message.kind === 'location' && p?.lat != null && p?.lng != null ? (
            <LocationBubble lat={p.lat} lng={p.lng} accuracy={p.accuracy_m} label={senderName} />
          ) : isImage ? (
            <ImageBubble
              path={p.path as string}
              width={p.width}
              height={p.height}
              label={mine ? 'ti' : senderName}
            />
          ) : (
            <Text style={[styles.body, mine && styles.bodyMine]}>{message.body}</Text>
          )}
          <Text style={[styles.meta, mine && styles.metaMine]}>
            {statusText ? `${time} · ${statusText}` : time}
          </Text>
        </Pressable>
      </View>
      <ReactionChips groups={reactions} alignRight={mine} onToggle={onToggleReaction} />
    </View>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },

  subtitle: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    color: colors.primary,
    fontFamily: fontFamily.medium,
    fontSize: 13,
  },
  list: { padding: spacing.md, gap: spacing.sm },
  bubbleBlock: { gap: 0 },
  bubbleRow: { flexDirection: 'row' },
  imageBubble: { paddingHorizontal: 4, paddingTop: 4 },
  quote: {
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    marginBottom: 2,
  },
  quoteMine: { borderLeftColor: colors.onPrimary, backgroundColor: 'rgba(255,255,255,0.18)' },
  quoteName: { fontSize: 13, fontFamily: fontFamily.semibold, color: colors.primary },
  quoteText: { fontSize: 14, fontFamily: fontFamily.regular, color: colors.muted },
  left: { justifyContent: 'flex-start' },
  right: { justifyContent: 'flex-end' },
  bubble: {
    maxWidth: '80%',
    borderRadius: 18,
    paddingHorizontal: spacing.md - 4,
    paddingVertical: spacing.sm,
    gap: 2,
  },
  mineTail: { borderBottomRightRadius: 6 },
  theirsTail: { borderBottomLeftRadius: 6 },
  mine: { backgroundColor: colors.primary },
  theirs: {
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  sender: { fontSize: 13, fontFamily: fontFamily.semibold, color: colors.primary },
  body: { fontSize: 16, lineHeight: 22, fontFamily: fontFamily.regular, color: colors.text },
  bodyMine: { color: colors.onPrimary },
  meta: {
    fontSize: 11,
    fontFamily: fontFamily.regular,
    color: colors.subtle,
    alignSelf: 'flex-end',
  },
  metaMine: { color: colors.onPrimary, opacity: 0.8 },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    padding: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: 22,
    backgroundColor: colors.surfaceAlt,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 140,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    paddingTop: 11,
    paddingBottom: 11,
    fontSize: 16,
    fontFamily: fontFamily.regular,
    color: colors.text,
  },
  emojiToggle: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  replyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    paddingVertical: spacing.xs,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  replyAccent: { width: 3, alignSelf: 'stretch', borderRadius: 2, backgroundColor: colors.primary },
  replyName: { fontSize: 13, fontFamily: fontFamily.semibold, color: colors.primary },
  replyText: { fontSize: 14, fontFamily: fontFamily.regular, color: colors.muted },
  attachRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  attachChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
  },
  attachLabel: { color: colors.primary, fontFamily: fontFamily.semibold, fontSize: 15 },
  send: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: colors.primary,
  },
  dimmed: { opacity: 0.5 },
  leave: { padding: spacing.md, alignItems: 'center' },
  leaveText: { color: colors.danger, fontFamily: fontFamily.semibold },
}));
