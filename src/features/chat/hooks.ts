import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';

import { supabase } from '@/lib/supabase';

import {
  chatKeys,
  fetchChatMembers,
  fetchConversations,
  fetchMessages,
  type ChatMember,
} from './api';
import { upsertMessage, type Message } from './model';

const TYPING_SEND_EVERY_MS = 2_000;
const TYPING_SHOW_FOR_MS = 4_000;

/** Conversation list; refreshed live when any visible message arrives. */
export function useConversations() {
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: chatKeys.list, queryFn: fetchConversations });
  // Unique per mounted hook: the map and the chat list can both be mounted at once, and
  // supabase.channel() reuses an existing channel with the same name.
  const instance = useId();
  useEffect(() => {
    const channel = supabase
      .channel(`conversations${instance}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, () => {
        void queryClient.invalidateQueries({ queryKey: chatKeys.list });
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient, instance]);
  return query;
}

/**
 * Messages, read markers, typing (Broadcast) and online (Presence) for one conversation.
 * Messages arrive via postgres_changes filtered by conversation (RLS still applies).
 */
export function useChat(conversationId: string, myId: string, myName: string) {
  const queryClient = useQueryClient();
  const messages = useQuery({
    queryKey: chatKeys.messages(conversationId),
    queryFn: () => fetchMessages(conversationId),
  });
  const members = useQuery({
    queryKey: chatKeys.members(conversationId),
    queryFn: () => fetchChatMembers(conversationId),
  });
  const [typing, setTyping] = useState<Record<string, { name: string; until: number }>>({});
  const [online, setOnline] = useState<string[]>([]);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const lastTypingSent = useRef(0);

  useEffect(() => {
    const filter = `conversation_id=eq.${conversationId}`;
    const channel = supabase.channel(`chat:${conversationId}`, {
      config: { presence: { key: myId }, broadcast: { self: false } },
    });
    channel
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter },
        (p) => {
          const m = p.new as Message;
          queryClient.setQueryData<Message[]>(chatKeys.messages(conversationId), (old) =>
            upsertMessage(old ?? [], m),
          );
          setTyping((t) => {
            const { [m.sender_id]: _gone, ...rest } = t;
            return rest;
          });
        },
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'conversation_members', filter },
        (p) => {
          const row = p.new as { user_id: string; last_read_at: string | null };
          queryClient.setQueryData<ChatMember[]>(chatKeys.members(conversationId), (old) =>
            old?.map((m) =>
              m.user_id === row.user_id ? { ...m, last_read_at: row.last_read_at } : m,
            ),
          );
        },
      )
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        const { user_id, name } = payload as { user_id: string; name: string };
        if (user_id === myId) return;
        setTyping((t) => ({ ...t, [user_id]: { name, until: Date.now() + TYPING_SHOW_FOR_MS } }));
      })
      .on('presence', { event: 'sync' }, () => {
        setOnline(Object.keys(channel.presenceState()).filter((k) => k !== myId));
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') void channel.track({ online_at: new Date().toISOString() });
      });
    channelRef.current = channel;
    return () => {
      channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [conversationId, myId, queryClient]);

  // Expire typing indicators.
  useEffect(() => {
    const keys = Object.keys(typing);
    if (keys.length === 0) return;
    const timer = setInterval(() => {
      const now = Date.now();
      setTyping((t) => Object.fromEntries(Object.entries(t).filter(([, v]) => v.until > now)));
    }, 1_000);
    return () => clearInterval(timer);
  }, [typing]);

  const sendTyping = useCallback(() => {
    const now = Date.now();
    if (now - lastTypingSent.current < TYPING_SEND_EVERY_MS) return;
    lastTypingSent.current = now;
    void channelRef.current?.send({
      type: 'broadcast',
      event: 'typing',
      payload: { user_id: myId, name: myName },
    });
  }, [myId, myName]);

  const addLocal = useCallback(
    (m: Message) =>
      queryClient.setQueryData<Message[]>(chatKeys.messages(conversationId), (old) =>
        upsertMessage(old ?? [], m),
      ),
    [conversationId, queryClient],
  );

  return {
    messages,
    members,
    typingNames: Object.values(typing).map((t) => t.name),
    online,
    sendTyping,
    addLocal,
  };
}
