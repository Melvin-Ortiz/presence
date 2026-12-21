import type { ImagePickerAsset } from 'expo-image-picker';
import * as Location from 'expo-location';

import { supabase } from '@/lib/supabase';

import {
  chatImagePath,
  MAX_IMAGE_BYTES,
  type ConversationRow,
  type Message,
  type Reaction,
  type ReadMarker,
} from './model';
import type { DirectChatStatus } from './requests';
import { buildMates, mergeFriends, type FriendCard, type Mate, type MateRow } from './people';
import {
  attachmentPath,
  attachmentProblem,
  attachmentType,
  cleanFileName,
  MAX_VIDEO_MS,
} from './attachments';
import { MAX_VOICE_BYTES, MAX_VOICE_MS, MIN_VOICE_MS, voicePath } from './voice';
import { track } from '@/lib/telemetry';

export const chatKeys = {
  list: ['conversations'] as const,
  messages: (id: string) => ['messages', id] as const,
  markers: (id: string) => ['read-markers', id] as const,
  members: (id: string) => ['chat-members', id] as const,
  reactions: (id: string) => ['reactions', id] as const,
  media: (path: string) => ['chat-media', path] as const,
  photos: (id: string) => ['chat-photos', id] as const,
  status: (id: string) => ['chat-status', id] as const,
};

const MESSAGE_COLUMNS =
  'id, conversation_id, sender_id, kind, body, payload, created_at, deleted_at, reply_to';
const PAGE = 50;

export async function fetchConversations(): Promise<ConversationRow[]> {
  const { data, error } = await supabase.rpc('list_conversations');
  if (error) throw error;
  return (data as ConversationRow[]).map((c) => ({ ...c, unread_count: Number(c.unread_count) }));
}

export async function fetchMessages(conversationId: string, before?: string): Promise<Message[]> {
  let q = supabase
    .from('messages')
    .select(MESSAGE_COLUMNS)
    .eq('conversation_id', conversationId)
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(PAGE);
  if (before) q = q.lt('created_at', before);
  const { data, error } = await q;
  if (error) throw error;
  return data as Message[];
}

export const PHOTOS_PAGE = 60;

/** Photo messages of a chat, newest first, a page at a time (all of them, not only loaded ones). */
export async function fetchChatPhotos(conversationId: string, before?: string): Promise<Message[]> {
  let q = supabase
    .from('messages')
    .select(MESSAGE_COLUMNS)
    .eq('conversation_id', conversationId)
    .eq('kind', 'image')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(PHOTOS_PAGE);
  if (before) q = q.lt('created_at', before);
  const { data, error } = await q;
  if (error) throw error;
  return data as Message[];
}

export type ChatMember = ReadMarker & {
  muted: boolean;
  profile: {
    display_name: string;
    avatar_url: string | null;
    avatar_emoji: string | null;
    color: string;
  } | null;
};

export async function fetchChatMembers(conversationId: string): Promise<ChatMember[]> {
  const { data, error } = await supabase
    .from('conversation_members')
    .select(
      'user_id, last_read_at, muted, profile:profiles(display_name, avatar_url, avatar_emoji, color)',
    )
    .eq('conversation_id', conversationId);
  if (error) throw error;
  return data as unknown as ChatMember[];
}

/** Fire-and-forget: a failed notification never blocks or undoes the message. */
function notify(messageId: string) {
  supabase.functions
    .invoke('notify-message', { method: 'POST', body: { message_id: messageId } })
    .catch(() => undefined);
}

async function insertMessage(row: {
  /** Chosen by the phone for messages written offline, so a retry never sends twice. */
  id?: string;
  conversation_id: string;
  sender_id: string;
  kind: Message['kind'];
  body?: string;
  payload?: Message['payload'];
  reply_to?: string | null;
}): Promise<Message> {
  const { data, error } = await supabase
    .from('messages')
    .insert(row)
    .select(MESSAGE_COLUMNS)
    .single();
  if (error) throw error;
  notify(data.id);
  track('message_sent', { kind: row.kind === 'image' ? 'photo' : row.kind });
  return data as Message;
}

export function sendText(
  conversationId: string,
  senderId: string,
  body: string,
  replyTo: string | null = null,
  id?: string,
) {
  return insertMessage({
    ...(id ? { id } : {}),
    conversation_id: conversationId,
    sender_id: senderId,
    kind: 'text',
    body: body.trim(),
    reply_to: replyTo,
  });
}

/** Sends one of the app's stickers: the message holds only its id, no file. */
export function sendSticker(
  conversationId: string,
  senderId: string,
  sticker: string,
  replyTo: string | null = null,
) {
  return insertMessage({
    conversation_id: conversationId,
    sender_id: senderId,
    kind: 'sticker',
    payload: { sticker },
    reply_to: replyTo,
  });
}

const MEDIA_BUCKET = 'chat-media';
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const SIGNED_URL_TTL_S = 60 * 60;

/** Uploads a picked photo to the private chat-media bucket and sends it as a message. */
export async function sendImage(
  conversationId: string,
  senderId: string,
  asset: ImagePickerAsset,
  replyTo: string | null = null,
): Promise<Message> {
  const mimeType = asset.mimeType ?? 'image/jpeg';
  if (!ALLOWED_IMAGE_TYPES.includes(mimeType)) throw new Error('image_type_unsupported');
  const body = await (await fetch(asset.uri)).arrayBuffer();
  if (body.byteLength > MAX_IMAGE_BYTES) throw new Error('image_too_large');
  const path = chatImagePath(conversationId, senderId, mimeType, Date.now());
  const { error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, body, { contentType: mimeType, upsert: false });
  if (error) throw error;
  return insertMessage({
    conversation_id: conversationId,
    sender_id: senderId,
    kind: 'image',
    payload: { path, width: asset.width, height: asset.height },
    reply_to: replyTo,
  });
}

/**
 * Uploads a recorded voice note (AAC in an MP4 container, as expo-audio records it on
 * Android and iOS) and sends it. The waveform is the row of bars the bubble draws.
 */
export async function sendVoiceNote(
  conversationId: string,
  senderId: string,
  note: { uri: string; durationMs: number; waveform: number[] },
  replyTo: string | null = null,
): Promise<Message> {
  const durationMs = Math.round(note.durationMs);
  if (durationMs < MIN_VOICE_MS) throw new Error('voice_too_short');
  if (durationMs > MAX_VOICE_MS + 1000) throw new Error('voice_too_long');
  const body = await (await fetch(note.uri)).arrayBuffer();
  if (body.byteLength === 0) throw new Error('voice_empty');
  if (body.byteLength > MAX_VOICE_BYTES) throw new Error('voice_too_large');
  const path = voicePath(conversationId, senderId, Date.now());
  const { error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, body, { contentType: 'audio/mp4', upsert: false });
  if (error) throw error;
  try {
    return await insertMessage({
      conversation_id: conversationId,
      sender_id: senderId,
      kind: 'audio',
      payload: {
        path,
        duration_ms: Math.min(durationMs, MAX_VOICE_MS),
        waveform: note.waveform.slice(0, 100),
      },
      reply_to: replyTo,
    });
  } catch (e) {
    // No message points at the file: remove it so it does not use the free storage quota.
    await supabase.storage
      .from(MEDIA_BUCKET)
      .remove([path])
      .catch(() => undefined);
    throw e;
  }
}

/** Uploads an attachment to chat-media; removes it again if the message cannot be saved. */
async function sendAttachment(
  conversationId: string,
  senderId: string,
  kind: 'video' | 'file',
  file: { uri: string; type: string; durationMs?: number | null },
  payload: (path: string, bytes: number) => Record<string, unknown>,
  replyTo: string | null,
): Promise<Message> {
  const body = await (await fetch(file.uri)).arrayBuffer();
  const problem = attachmentProblem(kind, file.type, body.byteLength, file.durationMs);
  if (problem) throw new Error(problem);
  const path = attachmentPath(conversationId, senderId, file.type, Date.now());
  const { error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, body, { contentType: file.type, upsert: false });
  if (error) throw error;
  try {
    return await insertMessage({
      conversation_id: conversationId,
      sender_id: senderId,
      kind,
      payload: payload(path, body.byteLength),
      reply_to: replyTo,
    });
  } catch (e) {
    await supabase.storage
      .from(MEDIA_BUCKET)
      .remove([path])
      .catch(() => undefined);
    throw e;
  }
}

/** Sends a video picked from the gallery (with its sound, played by expo-video). */
export function sendVideo(
  conversationId: string,
  senderId: string,
  asset: ImagePickerAsset,
  replyTo: string | null = null,
): Promise<Message> {
  const type = attachmentType(asset.mimeType, asset.fileName) || 'video/mp4';
  const durationMs = Math.round(asset.duration ?? 0);
  return sendAttachment(
    conversationId,
    senderId,
    'video',
    { uri: asset.uri, type, durationMs },
    (path) => ({
      path,
      duration_ms: Math.min(durationMs, MAX_VIDEO_MS),
      ...(asset.width && asset.height ? { width: asset.width, height: asset.height } : {}),
    }),
    replyTo,
  );
}

/** Sends a document picked with the system file picker. */
export function sendDocument(
  conversationId: string,
  senderId: string,
  doc: { uri: string; name: string; mimeType?: string | null },
  replyTo: string | null = null,
): Promise<Message> {
  const name = cleanFileName(doc.name);
  const type = attachmentType(doc.mimeType, name);
  return sendAttachment(
    conversationId,
    senderId,
    'file',
    { uri: doc.uri, type },
    (path, bytes) => ({ path, name, size: bytes, mime: type }),
    replyTo,
  );
}

/** Short-lived URL for a chat photo; the bucket is private (members only, via RLS). */
export async function chatMediaUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(MEDIA_BUCKET)
    .createSignedUrl(path, SIGNED_URL_TTL_S);
  if (error) throw error;
  return data.signedUrl;
}

/**
 * Soft delete: the row stays (replies keep pointing at it) but disappears for everyone.
 * A photo's or voice note's file is removed too, so it stops counting against the free storage quota.
 */
export async function deleteMessage(message: Pick<Message, 'id' | 'kind' | 'payload'>) {
  const { error } = await supabase
    .from('messages')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', message.id);
  if (error) throw error;
  if (message.kind !== 'text' && message.kind !== 'location' && message.payload?.path) {
    await supabase.storage
      .from(MEDIA_BUCKET)
      .remove([message.payload.path])
      .catch(() => undefined);
  }
}

export async function fetchReactions(conversationId: string): Promise<Reaction[]> {
  const { data, error } = await supabase
    .from('message_reactions')
    .select('message_id, user_id, emoji, message:messages!inner(conversation_id)')
    .eq('message.conversation_id', conversationId)
    .order('created_at', { ascending: true })
    .limit(2000);
  if (error) throw error;
  return (data as unknown as Reaction[]).map(({ message_id, user_id, emoji }) => ({
    message_id,
    user_id,
    emoji,
  }));
}

export async function react(r: Reaction) {
  const { error } = await supabase.from('message_reactions').insert(r);
  // 23505: already there (double tap, or the realtime echo won the race).
  if (error && error.code !== '23505') throw error;
}

export async function unreact(r: Reaction) {
  const { error } = await supabase
    .from('message_reactions')
    .delete()
    .eq('message_id', r.message_id)
    .eq('user_id', r.user_id)
    .eq('emoji', r.emoji);
  if (error) throw error;
}

/** "Mi ubicación ahora": a one-off reading, sent as a message (works even while paused). */
export async function sendCurrentLocation(conversationId: string, senderId: string) {
  const fg = await Location.getForegroundPermissionsAsync();
  if (!fg.granted) throw new Error('location_permission_missing');
  const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
  return insertMessage({
    conversation_id: conversationId,
    sender_id: senderId,
    kind: 'location',
    payload: {
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      accuracy_m: pos.coords.accuracy,
    },
  });
}

export async function markRead(conversationId: string, userId: string) {
  const { error } = await supabase
    .from('conversation_members')
    .update({ last_read_at: new Date().toISOString() })
    .eq('conversation_id', conversationId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function setMuted(conversationId: string, userId: string, muted: boolean) {
  const { error } = await supabase
    .from('conversation_members')
    .update({ muted })
    .eq('conversation_id', conversationId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function openDirectChat(otherUserId: string): Promise<string> {
  const { data, error } = await supabase.rpc('get_or_create_direct', { other: otherUserId });
  if (error) throw error;
  return data as string;
}

/** Composer state of a direct chat (blocks, message policy, requests). Others are always open. */
export async function fetchDirectChatStatus(conversationId: string): Promise<DirectChatStatus> {
  const { data, error } = await supabase.rpc('direct_chat_status', {
    conversation: conversationId,
  });
  if (error) throw error;
  const row = (data as DirectChatStatus[])[0];
  return (
    row ?? {
      can_post: true,
      reason: null,
      request_state: null,
      request_mine: false,
      sent_in_request: 0,
    }
  );
}

export async function respondMessageRequest(conversationId: string, accept: boolean) {
  const { error } = await supabase.rpc('respond_message_request', {
    conversation: conversationId,
    accept,
  });
  if (error) throw error;
}

export async function createGroup(title: string, members: string[]): Promise<string> {
  const { data, error } = await supabase.rpc('create_group', { title: title.trim(), members });
  if (error) throw error;
  return data as string;
}

export async function leaveGroup(conversationId: string) {
  const { error } = await supabase.rpc('leave_group', { conversation: conversationId });
  if (error) throw error;
}

/** Everyone who shares a circle with me, with their profile and the circles we share. */
export async function fetchCircleMates(myId: string): Promise<Mate[]> {
  const { data, error } = await supabase
    .from('circle_members')
    .select(
      'user_id, circle:circles(id, name), profile:profiles(display_name, avatar_url, avatar_emoji, color, status_text)',
    )
    .neq('user_id', myId);
  if (error) throw error;
  return buildMates(data as unknown as MateRow[]);
}

/** Who I can start a chat or group with: circle mates and friends. */
export async function fetchChatPeople(myId: string): Promise<Mate[]> {
  const [mates, friends] = await Promise.all([
    fetchCircleMates(myId),
    supabase.rpc('list_friends').then(({ data, error }) => {
      if (error) throw error;
      return (data ?? []) as FriendCard[];
    }),
  ]);
  return mergeFriends(mates, friends);
}

export async function fetchNtfyTopic(): Promise<string | null> {
  const { data, error } = await supabase
    .from('notification_settings')
    .select('ntfy_topic')
    .maybeSingle();
  if (error) throw error;
  return data?.ntfy_topic ?? null;
}

export async function rotateNtfyTopic(): Promise<string> {
  const { data, error } = await supabase.rpc('rotate_ntfy_topic');
  if (error) throw error;
  return data as string;
}
