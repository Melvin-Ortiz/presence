import * as Location from 'expo-location';

import { supabase } from '@/lib/supabase';

import type { ConversationRow, Message, ReadMarker } from './model';

export const chatKeys = {
  list: ['conversations'] as const,
  messages: (id: string) => ['messages', id] as const,
  markers: (id: string) => ['read-markers', id] as const,
  members: (id: string) => ['chat-members', id] as const,
};

const MESSAGE_COLUMNS =
  'id, conversation_id, sender_id, kind, body, payload, created_at, deleted_at';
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
  conversation_id: string;
  sender_id: string;
  kind: Message['kind'];
  body?: string;
  payload?: Message['payload'];
}): Promise<Message> {
  const { data, error } = await supabase
    .from('messages')
    .insert(row)
    .select(MESSAGE_COLUMNS)
    .single();
  if (error) throw error;
  notify(data.id);
  return data as Message;
}

export function sendText(conversationId: string, senderId: string, body: string) {
  return insertMessage({
    conversation_id: conversationId,
    sender_id: senderId,
    kind: 'text',
    body: body.trim(),
  });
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

export async function createGroup(title: string, members: string[]): Promise<string> {
  const { data, error } = await supabase.rpc('create_group', { title: title.trim(), members });
  if (error) throw error;
  return data as string;
}

export async function leaveGroup(conversationId: string) {
  const { error } = await supabase.rpc('leave_group', { conversation: conversationId });
  if (error) throw error;
}

/** Everyone who shares at least one circle with me (candidates for a group). */
export async function fetchCircleMates(myId: string) {
  const { data, error } = await supabase
    .from('circle_members')
    .select('user_id, profile:profiles(display_name)')
    .neq('user_id', myId);
  if (error) throw error;
  const seen = new Map<string, string>();
  for (const row of data as unknown as {
    user_id: string;
    profile: { display_name: string } | null;
  }[]) {
    if (row.profile && !seen.has(row.user_id)) seen.set(row.user_id, row.profile.display_name);
  }
  return [...seen].map(([user_id, display_name]) => ({ user_id, display_name }));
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
