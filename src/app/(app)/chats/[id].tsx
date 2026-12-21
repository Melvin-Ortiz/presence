import { onlineManager, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Alert,
  AppState,
  FlatList,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeIn, FadeOut, useSharedValue } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useUserId } from '@/features/auth/session';
import {
  chatKeys,
  deleteMessage,
  leaveGroup,
  markRead,
  fetchDirectChatStatus,
  respondMessageRequest,
  react,
  sendCurrentLocation,
  sendDocument,
  sendImage,
  sendSticker,
  sendText,
  sendVideo,
  sendVoiceNote,
  setMuted,
  unreact,
} from '@/features/chat/api';
import { backgroundFor, useChatBackgrounds } from '@/features/chat/backgrounds';
import { ChatBackdrop } from '@/features/chat/ChatBackdrop';
import { FileBubble, VideoBubble } from '@/features/chat/AttachmentBubbles';
import { DOCUMENT_TYPES } from '@/features/chat/attachments';
import { EmojiBar } from '@/features/chat/EmojiBar';
import { StickerBubble } from '@/features/chat/StickerBubble';
import { isSticker as isStickerId } from '@/features/chat/stickers';
import { useChat, useConversations } from '@/features/chat/hooks';
import {
  failedIds,
  flushOutbox,
  newMessageId,
  outboxKeys,
  pendingIds,
  queueText,
} from '@/features/chat/outbox';
import { ImageBubble } from '@/features/chat/ImageBubble';
import { clockText, LATE_AFTER_MS } from '@/features/alerts/outbox-rules';
import { LocationBubble } from '@/features/chat/LocationBubble';
import { MessageActions, type MessageAction } from '@/features/chat/MessageActions';
import { SwipeToReply } from '@/features/chat/SwipeToReply';
import {
  addReaction,
  conversationTitle,
  dayLabel,
  differentDay,
  groupReactions,
  messageStatus,
  messageSummary,
  removeReaction,
  sameBlock,
  typingLabel,
  validateMessage,
  type Message,
  type ReactionGroup,
} from '@/features/chat/model';
import { ReactionChips } from '@/features/chat/ReactionChips';
import { useVoiceRecorder } from '@/features/chat/useVoiceRecorder';
import { nextVoiceNote } from '@/features/chat/voice';
import {
  VoiceHint,
  VoiceHoldPanel,
  VoiceLockedPanel,
  VoiceLockHint,
  VoiceMicButton,
  VoiceReviewPanel,
} from '@/features/chat/VoiceComposer';
import { ClosedComposer, RequestBar } from '@/features/chat/RequestBar';
import { composerMode } from '@/features/chat/requests';
import { fetchRestriction, modKeys } from '@/features/moderation/api';
import { restrictionState, restrictionText } from '@/features/moderation/model';
import { blockUser, unblockUser } from '@/features/friends/api';
import { useVoiceTrack, VoiceNoteBubble } from '@/features/chat/VoiceNoteBubble';
import { forgetVoice, pauseVoice, setVoiceQueue } from '@/features/chat/voice-player';
import { fetchProfile } from '@/features/profile/api';
import { errorKind, toUserMessage } from '@/lib/errors';
import { queryKeys } from '@/lib/query';
import type { SheetAction } from '@/ui/ActionSheet';
import { PopoverMenu } from '@/ui/PopoverMenu';
import { withAlpha } from '@/ui/color';
import { clockTime } from '@/features/map/model';
import {
  Avatar,
  ErrorState,
  ErrorText,
  Icon,
  IconButton,
  Loading,
  Text as UIText,
} from '@/ui/components';
import { haptics } from '@/ui/haptics';
import { KeyboardAware } from '@/ui/keyboard';
import { fontFamily, spacing } from '@/ui/theme';
import { makeStyles, useTheme } from '@/ui/ThemeProvider';
import { useScreenLoad, useTrackOnce } from '@/lib/telemetry/perf';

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
  // Messages written offline: a clock until they go out, a warning if the server refused one.
  const waiting = useQuery({
    queryKey: outboxKeys.pending,
    queryFn: pendingIds,
    staleTime: Infinity,
  });
  const refused = useQuery({
    queryKey: outboxKeys.failed,
    queryFn: failedIds,
    staleTime: Infinity,
  });
  const waitingIds = useMemo(() => new Set(waiting.data ?? []), [waiting.data]);
  const refusedIds = useMemo(() => new Set(refused.data ?? []), [refused.data]);
  useEffect(() => {
    void flushOutbox();
  }, [conversationId]);
  const list = useConversations();
  const conversation = list.data?.find((c) => c.id === conversationId);
  const isDirect = conversation?.kind === 'direct';
  const peerId = isDirect ? conversation?.member_ids.find((u) => u !== myId) : undefined;
  useTrackOnce('chat_opened', { chat_kind: conversation?.kind ?? 'other' }, Boolean(conversation));
  useScreenLoad('chat', Boolean(conversation));
  // Blocks, message policy and requests decide what replaces the composer (direct chats only).
  const status = useQuery({
    queryKey: chatKeys.status(conversationId),
    queryFn: () => fetchDirectChatStatus(conversationId),
    enabled: isDirect,
  });
  const mode = composerMode(isDirect ? status.data : null);
  // A moderation restriction closes the composer (circle chats stay open while muted).
  const restriction = useQuery({ queryKey: modKeys.restriction, queryFn: fetchRestriction });
  const restricted = restrictionState(restriction.data);
  const restrictedNote =
    restricted.level === 'suspended' ||
    (restricted.level === 'muted' && conversation && conversation.kind !== 'circle')
      ? restrictionText(restricted)
      : null;
  const [requestBusy, setRequestBusy] = useState<'accept' | 'delete' | 'block' | 'unblock' | null>(
    null,
  );
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState<'text' | 'location' | 'image' | 'file' | null>(null);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [actionFor, setActionFor] = useState<Message | null>(null);
  const [showEmojis, setShowEmojis] = useState(false);
  const [showAttach, setShowAttach] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  // Backgrounds are chosen on another screen: read them again when coming back.
  const backgrounds = useChatBackgrounds();
  useFocusEffect(backgrounds.reload);
  const [showJump, setShowJump] = useState(false);
  const listRef = useRef<FlatList<Message>>(null);
  const replyRef = useRef<Message | null>(null);
  useEffect(() => {
    replyRef.current = replyTo;
  }, [replyTo]);
  const [screenReader, setScreenReader] = useState(false);
  const [composerHeight, setComposerHeight] = useState(60);
  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const makeTrack = useVoiceTrack();
  const voice = useVoiceRecorder({
    onSend: async (note) => {
      const sent = await sendVoiceNote(conversationId, myId, note, replyRef.current?.id ?? null);
      chat.addLocal(sent);
      setReplyTo(null);
      haptics.success();
    },
    onError: setError,
  });
  const voiceSendMode =
    voice.phase === 'locked' || voice.phase === 'review' || voice.phase === 'sending';

  useEffect(() => {
    // react-native-web always answers true; the app itself only ships on phones.
    if (Platform.OS === 'web') return;
    void AccessibilityInfo.isScreenReaderEnabled().then(setScreenReader);
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setScreenReader);
    return () => sub.remove();
  }, []);

  // A run of incoming voice notes plays one after another; leaving the chat stops playback.
  const messagesRef = useRef<Message[]>([]);
  useEffect(() => {
    messagesRef.current = chat.messages.data ?? [];
  }, [chat.messages.data]);
  useEffect(() => {
    setVoiceQueue((id) => {
      const next = nextVoiceNote(messagesRef.current, id, myId);
      return next?.payload?.path
        ? makeTrack(next.id, next.payload.path, next.payload.duration_ms)
        : null;
    });
    const sub = AppState.addEventListener('change', (s) => s === 'background' && pauseVoice());
    return () => {
      sub.remove();
      setVoiceQueue(null);
      pauseVoice();
    };
  }, [myId, makeTrack]);

  const memberData = chat.members.data;
  const members = useMemo(() => memberData ?? [], [memberData]);
  const me = members.find((m) => m.user_id === myId);
  const names = useMemo(
    () => new Map(members.map((m) => [m.user_id, m.profile?.display_name ?? 'Alguien'])),
    [members],
  );
  const profiles = useMemo(() => new Map(members.map((m) => [m.user_id, m.profile])), [members]);
  const chatBackground = backgroundFor(backgrounds.prefs, conversationId);
  // Over a chosen background the composer floats on it, as on WhatsApp: no bar, a white pill.
  const floating = chatBackground.kind !== 'default';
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
    // An unanswered request is never marked read: the sender learns nothing until I accept.
    if (mode.kind === 'respond') return;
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
  }, [conversationId, myId, newest, queryClient, mode.kind]);

  useEffect(() => {
    if (isDirect) void queryClient.invalidateQueries({ queryKey: chatKeys.status(conversationId) });
  }, [isDirect, newest, conversationId, queryClient]);

  async function onRequest(action: 'accept' | 'delete' | 'block' | 'unblock') {
    if (!peerId) return;
    setRequestBusy(action);
    setError(null);
    try {
      if (action === 'block') await blockUser(peerId);
      if (action === 'unblock') await unblockUser(peerId);
      if (action === 'accept' || action === 'delete' || action === 'block') {
        if (mode.kind === 'respond')
          await respondMessageRequest(conversationId, action === 'accept');
      }
      haptics.success();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: chatKeys.status(conversationId) }),
        queryClient.invalidateQueries({ queryKey: chatKeys.list }),
      ]);
      if (action === 'delete' || (action === 'block' && mode.kind === 'respond')) router.back();
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setRequestBusy(null);
    }
  }

  function confirmBlock() {
    Alert.alert(`¿Bloquear a ${title}?`, 'No podrá escribirte, verte ni enviarte solicitudes.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Bloquear', style: 'destructive', onPress: () => void onRequest('block') },
    ]);
  }

  async function onSend() {
    const invalid = validateMessage(draft);
    if (invalid) return setError(invalid);
    setSending('text');
    setError(null);
    const id = newMessageId();
    const queue = () => {
      queueText({
        id,
        conversation_id: conversationId,
        sender_id: myId,
        body: draft,
        reply_to: replyTo?.id ?? null,
      });
      setDraft('');
      setReplyTo(null);
    };
    // Without connection the message waits on the phone and goes out when it comes back.
    if (!onlineManager.isOnline()) {
      queue();
      setSending(null);
      return;
    }
    try {
      chat.addLocal(await sendText(conversationId, myId, draft, replyTo?.id ?? null, id));
      setDraft('');
      setReplyTo(null);
      if (isDirect)
        void queryClient.invalidateQueries({ queryKey: chatKeys.status(conversationId) });
    } catch (e) {
      if (errorKind(e) === 'offline') queue();
      else setError(toUserMessage(e));
    } finally {
      setSending(null);
    }
  }

  async function onSticker(sticker: string) {
    setSending('image');
    setError(null);
    try {
      chat.addLocal(await sendSticker(conversationId, myId, sticker, replyTo?.id ?? null));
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
    let result: ImagePicker.ImagePickerResult;
    try {
      result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        quality: 0.7,
        exif: false,
        // Videos: 5 minutes at most, medium quality on iPhone to keep them under 25 MB.
        videoMaxDuration: 300,
        videoQuality: ImagePicker.UIImagePickerControllerQualityType.Medium,
      });
    } catch (e) {
      setError(toUserMessage(e));
      return;
    }
    const asset = result.canceled ? null : result.assets[0];
    if (!asset) return;
    const isVideo = asset.type === 'video';
    setSending(isVideo ? 'file' : 'image');
    setError(null);
    try {
      chat.addLocal(
        await (isVideo ? sendVideo : sendImage)(conversationId, myId, asset, replyTo?.id ?? null),
      );
      if (!isVideo) {
        void queryClient.invalidateQueries({ queryKey: chatKeys.photos(conversationId) });
      }
      setReplyTo(null);
      haptics.success();
    } catch (e) {
      setError(toUserMessage(e));
    } finally {
      setSending(null);
    }
  }

  async function onPickDocument() {
    setShowAttach(false);
    let result: DocumentPicker.DocumentPickerResult;
    try {
      result = await DocumentPicker.getDocumentAsync({
        type: [...Object.keys(DOCUMENT_TYPES)],
        copyToCacheDirectory: true,
        multiple: false,
      });
    } catch (e) {
      setError(toUserMessage(e));
      return;
    }
    const doc = result.canceled ? null : result.assets[0];
    if (!doc) return;
    setSending('file');
    setError(null);
    try {
      chat.addLocal(await sendDocument(conversationId, myId, doc, replyTo?.id ?? null));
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
    if (action === 'report') {
      router.push({
        pathname: '/report',
        params: {
          user: message.sender_id,
          name: names.get(message.sender_id) ?? '',
          message: message.id,
        },
      });
      return;
    }
    Alert.alert('¿Eliminar el mensaje?', 'Desaparecerá para todas las personas del chat.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () => {
          chat.removeLocal(message.id);
          if (message.kind === 'audio') forgetVoice(message.id);
          deleteMessage(message)
            .then(() => {
              if (message.kind === 'image')
                void queryClient.invalidateQueries({ queryKey: chatKeys.photos(conversationId) });
            })
            .catch((e) => {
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
  const photoCount = (chat.messages.data ?? []).filter(
    (m) => m.kind === 'image' && !m.deleted_at,
  ).length;
  const menuActions: SheetAction[] = [
    {
      id: 'mute',
      label: me?.muted ? 'Activar avisos' : 'Silenciar avisos',
      hint: me?.muted ? 'Vuelves a recibir avisos de este chat' : 'Sin avisos de este chat',
      icon: me?.muted ? 'notifications-outline' : 'notifications-off-outline',
      onPress: () => void onToggleMute(),
    },
    {
      id: 'media',
      label: 'Fotos del chat',
      hint:
        photoCount === 0
          ? 'Aún no hay fotos'
          : `${photoCount} ${photoCount === 1 ? 'foto' : 'fotos'}`,
      icon: 'images-outline',
      onPress: () => router.push({ pathname: '/chats/media', params: { id: conversationId } }),
    },
    {
      id: 'background',
      label: 'Fondo del chat',
      icon: 'color-palette-outline',
      onPress: () => router.push({ pathname: '/chats/background', params: { id: conversationId } }),
    },
    {
      id: 'location',
      label: 'Compartir mi ubicación',
      icon: 'location-outline',
      onPress: () => void onShareLocation(),
    },
    ...(conversation?.kind === 'group'
      ? [
          {
            id: 'leave',
            label: 'Salir del grupo',
            icon: 'exit-outline' as const,
            danger: true,
            onPress: () =>
              Alert.alert('¿Salir del grupo?', 'Dejarás de ver sus mensajes.', [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Salir', style: 'destructive', onPress: () => void onLeave() },
              ]),
          },
        ]
      : []),
  ];
  const onlineNames = chat.online.map((u) => names.get(u)).filter(Boolean);
  const subtitle =
    typingLabel(chat.typingNames) ??
    (onlineNames.length > 0 ? `En línea: ${onlineNames.join(', ')}` : null);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom', 'left', 'right']}>
      <ChatBackdrop background={chatBackground} />
      <Stack.Screen
        options={{
          title,
          headerTitle: () => (
            <ChatHeader
              title={title}
              subtitle={
                subtitle ??
                (conversation?.kind === 'direct'
                  ? 'Chat privado'
                  : `${members.length} ${members.length === 1 ? 'persona' : 'personas'}`)
              }
              live={!!subtitle}
              muted={!!me?.muted}
              kind={conversation?.kind ?? 'direct'}
              color={
                conversation?.kind === 'direct'
                  ? (profiles.get(members.find((m) => m.user_id !== myId)?.user_id ?? '')?.color ??
                    t.colors.primary)
                  : t.colors.primary
              }
              emoji={
                conversation?.kind === 'direct'
                  ? (profiles.get(members.find((m) => m.user_id !== myId)?.user_id ?? '')
                      ?.avatar_emoji ?? null)
                  : null
              }
              photo={
                conversation?.kind === 'direct'
                  ? (profiles.get(members.find((m) => m.user_id !== myId)?.user_id ?? '')
                      ?.avatar_url ?? null)
                  : null
              }
              onOpen={
                peerId
                  ? () => router.push({ pathname: '/people/[id]', params: { id: peerId } })
                  : conversation?.kind === 'circle' && conversation.circle_id
                    ? () =>
                        router.push({
                          pathname: '/circles/[id]',
                          params: { id: conversation.circle_id as string },
                        })
                    : undefined
              }
            />
          ),
          headerRight: () => (
            <IconButton
              icon="ellipsis-vertical"
              label="Opciones del chat"
              size={36}
              onPress={() => {
                haptics.tap();
                setShowMenu(true);
              }}
            />
          ),
        }}
      />
      <KeyboardAware>
        {chat.messages.isPending ? (
          <Loading />
        ) : chat.messages.error && !chat.messages.data ? (
          <View style={styles.flex}>
            <ErrorState error={chat.messages.error} onRetry={() => chat.messages.refetch()} />
          </View>
        ) : (
          <FlatList
            ref={listRef}
            inverted
            onScroll={(e) => {
              const far = e.nativeEvent.contentOffset.y > 600;
              if (far !== showJump) setShowJump(far);
            }}
            scrollEventThrottle={100}
            data={chat.messages.data ?? []}
            keyExtractor={(m) => m.id}
            contentContainerStyle={styles.list}
            renderItem={({ item, index }) => {
              const quoted = item.reply_to ? byId.get(item.reply_to) : undefined;
              const all = chat.messages.data ?? [];
              // Inverted list: index + 1 is the older neighbour, index - 1 the newer one.
              const older = all[index + 1];
              const newer = all[index - 1];
              const showDay = !older || differentDay(item.created_at, older.created_at);
              const groupChat = conversation?.kind !== 'direct';
              const sender = profiles.get(item.sender_id);
              return (
                <View>
                  {showDay ? (
                    <View style={styles.dayWrap}>
                      <Text style={styles.day}>{dayLabel(item.created_at)}</Text>
                    </View>
                  ) : null}
                  <Bubble
                    firstInBlock={!sameBlock(item, older)}
                    lastInBlock={!sameBlock(item, newer)}
                    avatar={
                      groupChat && item.sender_id !== myId
                        ? {
                            color: sender?.color ?? t.colors.primary,
                            emoji: sender?.avatar_emoji ?? null,
                            url: sender?.avatar_url ?? null,
                          }
                        : null
                    }
                    message={item}
                    mine={item.sender_id === myId}
                    senderName={names.get(item.sender_id) ?? 'Alguien'}
                    showName={conversation?.kind !== 'direct'}
                    nameColor={sender?.color ?? t.colors.primary}
                    status={
                      refusedIds.has(item.id)
                        ? 'failed'
                        : waitingIds.has(item.id)
                          ? 'pending'
                          : messageStatus(item, members, myId)
                    }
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
                    onMore={() => setActionFor(item)}
                    onReply={() => setReplyTo(item)}
                    onToggleReaction={(emoji, mine) => void onToggleReaction(item, emoji, mine)}
                  />
                </View>
              );
            }}
          />
        )}
        {showJump ? (
          <Animated.View
            entering={FadeIn.duration(150)}
            exiting={FadeOut.duration(120)}
            style={styles.jumpWrap}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ir a los mensajes más recientes"
              onPress={() => {
                haptics.tap();
                listRef.current?.scrollToOffset({ offset: 0, animated: true });
              }}
              style={({ pressed }) => [styles.jump, t.shadows.md, pressed && styles.dimmed]}
            >
              <Icon name="chevron-down" size={22} color={t.colors.text} />
            </Pressable>
          </Animated.View>
        ) : null}
        <ErrorText>
          {error ??
            (chat.messages.error && chat.messages.data ? toUserMessage(chat.messages.error) : null)}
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
          <Animated.View
            entering={FadeIn.duration(150)}
            style={styles.attachPanel}
            accessibilityRole="menu"
          >
            {[
              {
                id: 'photo',
                label: 'Galería',
                icon: 'images' as const,
                color: '#7C3AED',
                a11y: 'Enviar una foto o un video de la galería',
                run: () => void onPickImage(),
              },
              {
                id: 'document',
                label: 'Documento',
                icon: 'document-text' as const,
                color: '#2563EB',
                a11y: 'Enviar un documento',
                run: () => void onPickDocument(),
              },
              {
                id: 'location',
                label: 'Ubicación',
                icon: 'location' as const,
                color: '#059669',
                a11y: 'Compartir mi ubicación ahora',
                run: () => {
                  setShowAttach(false);
                  void onShareLocation();
                },
              },
              {
                id: 'emoji',
                label: 'Emojis',
                icon: 'happy' as const,
                color: '#D97706',
                a11y: 'Mostrar emojis',
                run: () => {
                  setShowAttach(false);
                  Keyboard.dismiss();
                  setShowEmojis(true);
                },
              },
            ].map((o) => (
              <Pressable
                key={o.id}
                accessibilityRole="menuitem"
                accessibilityLabel={o.a11y}
                onPress={() => {
                  haptics.tap();
                  o.run();
                }}
                style={({ pressed }) => [styles.attachTile, pressed && styles.dimmed]}
              >
                <View style={[styles.attachIcon, { backgroundColor: o.color }]}>
                  <Icon name={o.icon} size={24} color="#FFFFFF" />
                </View>
                <Text style={styles.attachLabel}>{o.label}</Text>
              </Pressable>
            ))}
          </Animated.View>
        ) : null}
        {showEmojis ? (
          <EmojiBar
            onPick={(e) => setDraft((d) => d + e)}
            onSticker={mode.kind === 'textOnly' || sending !== null ? undefined : onSticker}
          />
        ) : null}
        {voice.phase === 'holding' ? <VoiceLockHint dy={dragY} bottom={composerHeight} /> : null}
        {voice.hint ? <VoiceHint text={voice.hint} bottom={composerHeight} /> : null}
        {mode.kind === 'textOnly' ? (
          <UIText variant="caption" tone="subtle" numberOfLines={1} style={styles.requestHint}>
            {mode.hint}
          </UIText>
        ) : null}
        {restrictedNote ? (
          <ClosedComposer
            note={restrictedNote}
            action={{ label: 'Ver', onPress: () => router.push('/settings/notices') }}
          />
        ) : mode.kind === 'respond' ? (
          <RequestBar
            name={title}
            busy={requestBusy === 'unblock' ? null : requestBusy}
            onAccept={() => void onRequest('accept')}
            onDelete={() => void onRequest('delete')}
            onBlock={confirmBlock}
          />
        ) : mode.kind === 'closed' ? (
          <ClosedComposer
            note={mode.note}
            action={
              mode.unblock
                ? {
                    label: 'Desbloquear',
                    busy: requestBusy === 'unblock',
                    onPress: () => void onRequest('unblock'),
                  }
                : undefined
            }
          />
        ) : (
          <View
            style={[styles.composer, floating && styles.composerFloating]}
            onLayout={(e) => setComposerHeight(Math.round(e.nativeEvent.layout.height))}
          >
            {voice.phase === 'holding' ? (
              <VoiceHoldPanel voice={voice} dx={dragX} />
            ) : voice.phase === 'locked' ? (
              <VoiceLockedPanel voice={voice} />
            ) : voice.phase === 'review' || voice.phase === 'sending' ? (
              <VoiceReviewPanel voice={voice} />
            ) : (
              <>
                {mode.kind === 'textOnly' ? null : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      showAttach ? 'Cerrar adjuntos' : 'Adjuntar foto o ubicación'
                    }
                    accessibilityState={{ expanded: showAttach }}
                    onPress={() => {
                      haptics.tap();
                      setShowEmojis(false);
                      setShowAttach((v) => !v);
                    }}
                    disabled={sending !== null}
                    style={[styles.iconButton, floating && styles.floatingButton]}
                  >
                    {sending === 'location' || sending === 'image' || sending === 'file' ? (
                      <ActivityIndicator color={t.colors.primary} />
                    ) : (
                      <Icon
                        name={showAttach ? 'close' : 'add'}
                        size={28}
                        color={showAttach ? t.colors.text : t.colors.primary}
                      />
                    )}
                  </Pressable>
                )}
                <View style={[styles.inputWrap, floating && styles.inputFloating]}>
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
                    onFocus={() => setShowEmojis(false)}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={showEmojis ? 'Ocultar emojis' : 'Mostrar emojis'}
                    accessibilityState={{ expanded: showEmojis }}
                    onPress={() => {
                      haptics.tap();
                      setShowAttach(false);
                      // The panel takes the keyboard's place, like on WhatsApp.
                      if (!showEmojis) Keyboard.dismiss();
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
              </>
            )}
            {voiceSendMode ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Enviar nota de voz"
                onPress={() => {
                  haptics.impact();
                  voice.dispatch({ type: 'send' });
                }}
                disabled={voice.phase === 'sending' || (voice.phase === 'review' && !voice.review)}
                style={styles.send}
              >
                {voice.phase === 'sending' ? (
                  <ActivityIndicator color={t.colors.onPrimary} />
                ) : (
                  <Icon name="send" size={20} color={t.colors.onPrimary} />
                )}
              </Pressable>
            ) : draft.trim() || sending === 'text' ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Enviar"
                onPress={() => {
                  haptics.impact();
                  void onSend();
                }}
                disabled={sending !== null || !draft.trim()}
                style={[styles.send, sending !== null && styles.dimmed]}
              >
                {sending === 'text' ? (
                  <ActivityIndicator color={t.colors.onPrimary} />
                ) : (
                  <Icon name="arrow-up" size={22} color={t.colors.onPrimary} />
                )}
              </Pressable>
            ) : mode.kind === 'textOnly' ? null : (
              <VoiceMicButton voice={voice} screenReader={screenReader} dx={dragX} dy={dragY} />
            )}
          </View>
        )}
      </KeyboardAware>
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
      <PopoverMenu
        visible={showMenu}
        title={title}
        subtitle={
          conversation?.kind === 'direct'
            ? 'Chat privado'
            : `${members.length} ${members.length === 1 ? 'persona' : 'personas'}`
        }
        actions={menuActions}
        onClose={() => setShowMenu(false)}
      />
    </SafeAreaView>
  );
}

function Bubble({
  firstInBlock,
  lastInBlock,
  avatar,
  message,
  mine,
  senderName,
  showName,
  nameColor,
  status,
  quote,
  reactions,
  onLongPress,
  onMore,
  onReply,
  onToggleReaction,
}: {
  firstInBlock: boolean;
  lastInBlock: boolean;
  avatar: { color: string; emoji: string | null; url: string | null } | null;
  message: Message;
  mine: boolean;
  senderName: string;
  showName: boolean;
  nameColor: string;
  status: 'sent' | 'read' | 'pending' | 'failed' | null;
  quote: { name: string; text: string } | null;
  reactions: readonly ReactionGroup[];
  onLongPress: () => void;
  onMore: () => void;
  onReply: () => void;
  onToggleReaction: (emoji: string, mine: boolean) => void;
}) {
  const styles = useStyles();
  const t = useTheme();
  const statusText =
    status === 'read'
      ? 'Leído'
      : status === 'sent'
        ? 'Enviado'
        : status === 'pending'
          ? 'Se enviará al volver la conexión'
          : status === 'failed'
            ? 'No se envió'
            : '';
  const statusIcon =
    status === 'read'
      ? 'checkmark-done'
      : status === 'pending'
        ? 'time-outline'
        : status === 'failed'
          ? 'alert-circle'
          : 'checkmark';
  const time = clockTime(message.created_at);
  const p = message.payload;
  const isImage = message.kind === 'image' && !!p?.path;
  const isLocation = message.kind === 'location' && p?.lat != null && p?.lng != null;
  const isAudio = message.kind === 'audio';
  const isVideo = message.kind === 'video' && !!p?.path;
  const isFile = message.kind === 'file' && !!p?.path;
  const isSticker = message.kind === 'sticker' && isStickerId(p?.sticker);
  const meta = (onPhoto: boolean) => (
    <View style={styles.metaRow}>
      <Text style={[styles.meta, mine && styles.metaMine, onPhoto && styles.metaPhoto]}>
        {time}
      </Text>
      {status ? (
        <Icon
          name={statusIcon}
          size={15}
          color={
            status === 'failed'
              ? t.colors.danger
              : onPhoto
                ? '#FFFFFF'
                : status === 'read'
                  ? t.colors.readTick
                  : t.colors.bubbleMineMeta
          }
        />
      ) : null}
    </View>
  );
  const stickerMeta = (
    <View style={styles.metaRow}>
      <Text style={[styles.meta, { color: t.colors.subtle }]}>{time}</Text>
      {status ? (
        <Icon
          name={statusIcon}
          size={15}
          color={
            status === 'failed'
              ? t.colors.danger
              : status === 'read'
                ? t.colors.readTick
                : t.colors.subtle
          }
        />
      ) : null}
    </View>
  );
  const inner = (
    <>
      {showName && !mine && firstInBlock ? (
        <Text
          style={[
            styles.sender,
            { color: nameColor },
            (isImage || isLocation || isVideo) && styles.mediaPad,
          ]}
        >
          {senderName}
        </Text>
      ) : null}
      {quote ? (
        <View style={[styles.quote, mine && styles.quoteMine]}>
          {quote.name ? <Text style={styles.quoteName}>{quote.name}</Text> : null}
          <Text style={styles.quoteText} numberOfLines={2}>
            {quote.text}
          </Text>
        </View>
      ) : null}
      {isLocation ? (
        <LocationBubble
          lat={p.lat as number}
          lng={p.lng as number}
          accuracy={p.accuracy_m}
          label={senderName}
          event={p.event}
          lateAt={
            typeof p.at === 'number' && Date.parse(message.created_at) - p.at > LATE_AFTER_MS
              ? clockText(p.at)
              : null
          }
          meta={meta(false)}
          onLongPress={onLongPress}
        />
      ) : isSticker ? (
        <StickerBubble id={p?.sticker as string} meta={stickerMeta} />
      ) : isImage ? (
        <ImageBubble
          path={p.path as string}
          width={p.width}
          height={p.height}
          label={mine ? 'ti' : senderName}
          meta={meta(true)}
          onLongPress={onLongPress}
        />
      ) : isVideo ? (
        <VideoBubble
          path={p.path as string}
          width={p.width}
          height={p.height}
          durationMs={p.duration_ms}
          label={mine ? 'ti' : senderName}
          meta={meta(true)}
          onLongPress={onLongPress}
        />
      ) : isFile ? (
        <FileBubble
          path={p.path as string}
          name={p.name}
          size={p.size}
          mime={p.mime}
          mine={mine}
          meta={meta(false)}
          onLongPress={onLongPress}
        />
      ) : isAudio ? (
        <VoiceNoteBubble
          id={message.id}
          path={p?.path}
          durationMs={p?.duration_ms}
          waveform={p?.waveform}
          mine={mine}
          senderLabel={mine ? 'ti' : senderName}
          meta={meta(false)}
          onMore={onMore}
        />
      ) : (
        // Short texts keep the time on the same line; long ones push it under the text.
        <View style={styles.textRow}>
          <Text style={[styles.body, mine && styles.bodyMine]}>{message.body}</Text>
          {meta(false)}
        </View>
      )}
    </>
  );
  const shape = [
    styles.bubble,
    mine ? styles.mine : styles.theirs,
    (isImage || isLocation || isVideo) && styles.mediaBubble,
    isSticker && styles.stickerBubble,
    mine
      ? [!firstInBlock && styles.mineTop, lastInBlock && styles.mineTail]
      : [!firstInBlock && styles.theirsTop, lastInBlock && styles.theirsTail],
  ];
  return (
    <View style={[styles.bubbleBlock, !lastInBlock && styles.tight]}>
      {/* Voice notes keep the horizontal drag for scrubbing; reply to them from the menu. */}
      <SwipeToReply enabled={!isAudio} onReply={onReply}>
        <View style={[styles.bubbleRow, mine ? styles.right : styles.left]}>
          {avatar ? (
            <View style={styles.avatarSlot}>
              {lastInBlock ? (
                <Avatar
                  name={senderName}
                  url={avatar.url}
                  emoji={avatar.emoji}
                  color={avatar.color}
                  size={28}
                />
              ) : null}
            </View>
          ) : null}
          <Pressable
            onLongPress={onLongPress}
            delayLongPress={300}
            accessible={!isAudio}
            accessibilityRole="button"
            accessibilityHint="Mantén pulsado para reaccionar, responder o más opciones"
            accessibilityLabel={`${mine ? 'Tú' : senderName}, ${time}${
              statusText ? `, ${statusText}` : ''
            }${quote ? `, en respuesta a ${quote.text}` : ''}: ${messageSummary(message)}`}
            style={({ pressed }) => [styles.bubbleWrap, pressed && styles.pressedBubble]}
          >
            <View style={shape}>{inner}</View>
          </Pressable>
        </View>
      </SwipeToReply>
      <View style={avatar ? styles.reactionIndent : undefined}>
        <ReactionChips groups={reactions} alignRight={mine} onToggle={onToggleReaction} />
      </View>
    </View>
  );
}

/** Header title: avatar or group tile, name and a live line (typing, online or members). */
function ChatHeader({
  title,
  subtitle,
  live,
  muted,
  kind,
  color,
  emoji,
  photo,
  onOpen,
}: {
  title: string;
  subtitle: string;
  live: boolean;
  muted: boolean;
  kind: 'direct' | 'group' | 'circle';
  color: string;
  emoji: string | null;
  photo: string | null;
  /** Opens the person's profile (direct) or the circle (circle chat), as on WhatsApp. */
  onOpen?: () => void;
}) {
  const t = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onOpen}
      disabled={!onOpen}
      accessibilityRole={onOpen ? 'button' : 'header'}
      accessibilityHint={
        onOpen ? (kind === 'circle' ? 'Abre el círculo' : 'Abre el perfil') : undefined
      }
      style={({ pressed }) => [styles.header, pressed && onOpen ? styles.headerPressed : null]}
    >
      {kind === 'direct' ? (
        <Avatar name={title} url={photo} emoji={emoji} color={color} size={36} />
      ) : (
        <LinearGradient
          colors={t.colors.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerTile}
        >
          <Icon name={kind === 'circle' ? 'people' : 'chatbubbles'} size={18} color="#FFFFFF" />
        </LinearGradient>
      )}
      <View style={styles.headerText} accessibilityLiveRegion="polite">
        <View style={styles.headerTitle}>
          <UIText variant="bodyStrong" numberOfLines={1} style={styles.shrink}>
            {title}
          </UIText>
          {muted ? <Icon name="notifications-off" size={14} color={t.colors.subtle} /> : null}
        </View>
        <UIText variant="caption" numberOfLines={1} color={live ? t.colors.ok : t.colors.subtle}>
          {subtitle}
        </UIText>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  safe: { flex: 1, backgroundColor: colors.chatBackground },
  shrink: { flexShrink: 1 },
  flex: { flex: 1 },

  list: { paddingHorizontal: spacing.sm + 4, paddingVertical: spacing.md, gap: spacing.sm },
  bubbleBlock: { gap: 0 },
  tight: { marginBottom: -spacing.sm + 2 },
  bubbleRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  bubbleWrap: { maxWidth: '82%' },
  pressedBubble: { opacity: 0.85 },
  avatarSlot: { width: 28 },
  reactionIndent: { paddingLeft: 34 },
  dayWrap: { alignItems: 'center', paddingVertical: spacing.sm },
  day: {
    overflow: 'hidden',
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.surface,
    color: colors.muted,
    fontFamily: fontFamily.semibold,
    fontSize: 12,
  },
  headerTitle: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  headerPressed: { opacity: 0.6 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, maxWidth: 240 },
  headerTile: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: { flexShrink: 1 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    gap: 3,
    marginLeft: spacing.sm,
  },
  textRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    columnGap: 0,
  },
  mediaBubble: { padding: 4 },
  // Stickers float on the chat background, with no bubble behind them.
  stickerBubble: {
    backgroundColor: 'transparent',
    padding: 0,
    shadowOpacity: 0,
    elevation: 0,
  },
  mediaPad: { paddingHorizontal: spacing.xs, paddingTop: 2, paddingBottom: 4 },
  quote: {
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
    backgroundColor: withAlpha(colors.primary, 0.08),
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    marginBottom: 2,
  },
  quoteMine: { backgroundColor: withAlpha(colors.primary, 0.14) },
  quoteName: { fontSize: 13, fontFamily: fontFamily.semibold, color: colors.primary },
  quoteText: { fontSize: 14, fontFamily: fontFamily.regular, color: colors.muted },
  left: { justifyContent: 'flex-start' },
  right: { justifyContent: 'flex-end' },
  bubble: {
    borderRadius: 16,
    paddingHorizontal: spacing.sm + 2,
    paddingTop: 6,
    paddingBottom: 5,
    gap: 3,
    // Soft lift so bubbles read on the tinted background without heavy borders.
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  mine: { backgroundColor: colors.bubbleMine },
  theirs: { backgroundColor: colors.bubbleTheirs },
  mineTail: { borderBottomRightRadius: 4 },
  theirsTail: { borderBottomLeftRadius: 4 },
  mineTop: { borderTopRightRadius: 6 },
  theirsTop: { borderTopLeftRadius: 6 },
  sender: { fontSize: 13, fontFamily: fontFamily.semibold, color: colors.primary },
  body: {
    flexGrow: 1,
    flexShrink: 1,
    fontSize: 16,
    lineHeight: 22,
    fontFamily: fontFamily.regular,
    color: colors.text,
  },
  bodyMine: { color: colors.onBubbleMine },
  meta: {
    fontSize: 11,
    fontFamily: fontFamily.regular,
    color: colors.subtle,
  },
  metaMine: { color: colors.bubbleMineMeta },
  metaPhoto: { color: '#FFFFFF' },
  requestHint: { textAlign: 'center', paddingHorizontal: spacing.md, paddingBottom: spacing.xs },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    padding: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  composerFloating: { backgroundColor: 'transparent', borderTopWidth: 0 },
  floatingButton: {
    borderRadius: 22,
    backgroundColor: colors.surface,
    shadowColor: '#0F172A',
    shadowOpacity: 0.12,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  inputFloating: {
    backgroundColor: colors.surface,
    shadowColor: '#0F172A',
    shadowOpacity: 0.12,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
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
  attachPanel: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  attachTile: { alignItems: 'center', gap: 6, minWidth: 80 },
  attachIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachLabel: { color: colors.muted, fontFamily: fontFamily.medium, fontSize: 13 },
  jumpWrap: { position: 'absolute', right: spacing.md, bottom: 84 },
  jump: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.elevated,
  },
  send: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: colors.primary,
  },
  dimmed: { opacity: 0.5 },
}));
