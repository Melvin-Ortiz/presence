import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';

import { debounce, subscribeWithRecovery } from '@/lib/realtime';
import { supabase } from '@/lib/supabase';

import {
  chatKeys,
  chatMediaUrl,
  fetchChatMembers,
  fetchConversations,
  fetchMessages,
  fetchReactions,
  SIGNED_URL_TTL_S,
  type ChatMember,
} from './api';
import { addReaction, removeReaction, upsertMessage, type Message, type Reaction } from './model';
import { queuedFor } from './outbox';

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
    // One refetch per burst of messages, not one per message.
    const refresh = debounce(() => {
      void queryClient.invalidateQueries({ queryKey: chatKeys.list });
    }, 700);
    const channel = subscribeWithRecovery(
      supabase
        .channel(`conversations${instance}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, refresh),
      refresh,
    );
    return () => {
      refresh.cancel();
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
    // Messages written offline stay in the list until they are sent (outbox.ts).
    queryFn: async () =>
      queuedFor(conversationId).reduce(
        (list, m) => upsertMessage(list, m),
        await fetchMessages(conversationId),
      ),
  });
  const members = useQuery({
    queryKey: chatKeys.members(conversationId),
    queryFn: () => fetchChatMembers(conversationId),
  });
  const reactions = useQuery({
    queryKey: chatKeys.reactions(conversationId),
    queryFn: () => fetchReactions(conversationId),
  });
  const [typing, setTyping] = useState<Record<string, { name: string; until: number }>>({});
  const [online, setOnline] = useState<string[]>([]);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const lastTypingSent = useRef(0);

  useEffect(() => {
    const filter = `conversation_id=eq.${conversationId}`;
    const applyReaction = (r: Reaction | undefined, op: 'add' | 'remove') => {
      if (!r?.message_id || !r.user_id || !r.emoji) return;
      const shown = queryClient
        .getQueryData<Message[]>(chatKeys.messages(conversationId))
        ?.some((m) => m.id === r.message_id);
      if (!shown) return;
      const clean = { message_id: r.message_id, user_id: r.user_id, emoji: r.emoji };
      queryClient.setQueryData<Reaction[]>(chatKeys.reactions(conversationId), (old) =>
        op === 'add' ? addReaction(old ?? [], clean) : removeReaction(old ?? [], clean),
      );
    };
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
        { event: 'UPDATE', schema: 'public', table: 'messages', filter },
        (p) => {
          const m = p.new as Message;
          queryClient.setQueryData<Message[]>(chatKeys.messages(conversationId), (old) =>
            m.deleted_at ? (old ?? []).filter((x) => x.id !== m.id) : upsertMessage(old ?? [], m),
          );
        },
      )
      // message_reactions has no conversation column to filter on: RLS limits INSERTs to
      // chats I am in, and only reactions to messages on screen are applied. DELETE events
      // skip RLS (docs/04, Realtime), so removals travel by Broadcast on this channel.
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'message_reactions' },
        (p) => applyReaction(p.new as Reaction, 'add'),
      )
      .on('broadcast', { event: 'unreact' }, ({ payload }) =>
        applyReaction(payload as Reaction, 'remove'),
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
      });
    subscribeWithRecovery(
      channel,
      () => {
        // Back after a drop: fetch what arrived meanwhile.
        void queryClient.invalidateQueries({ queryKey: chatKeys.messages(conversationId) });
        void queryClient.invalidateQueries({ queryKey: chatKeys.members(conversationId) });
        void queryClient.invalidateQueries({ queryKey: chatKeys.reactions(conversationId) });
      },
      () => void channel.track({ online_at: new Date().toISOString() }),
    );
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

  const setReactions = useCallback(
    (update: (old: Reaction[]) => Reaction[]) =>
      queryClient.setQueryData<Reaction[]>(chatKeys.reactions(conversationId), (old) =>
        update(old ?? []),
      ),
    [conversationId, queryClient],
  );

  /** Tells the others in the chat that I removed a reaction (see the channel above). */
  const announceUnreact = useCallback((r: Reaction) => {
    void channelRef.current?.send({ type: 'broadcast', event: 'unreact', payload: r });
  }, []);

  const removeLocal = useCallback(
    (id: string) =>
      queryClient.setQueryData<Message[]>(chatKeys.messages(conversationId), (old) =>
        (old ?? []).filter((m) => m.id !== id),
      ),
    [conversationId, queryClient],
  );

  return {
    messages,
    members,
    reactions,
    setReactions,
    announceUnreact,
    removeLocal,
    typingNames: Object.values(typing).map((t) => t.name),
    online,
    sendTyping,
    addLocal,
  };
}

/** Signed URL for a chat photo, renewed before it expires. */
export function useChatMedia(path: string | undefined) {
  return useQuery({
    queryKey: chatKeys.media(path ?? ''),
    queryFn: () => chatMediaUrl(path as string),
    enabled: !!path,
    staleTime: (SIGNED_URL_TTL_S - 300) * 1000,
    gcTime: (SIGNED_URL_TTL_S - 300) * 1000,
  });
}
