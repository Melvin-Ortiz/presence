// Copyright © 2026 Quisoft One. Todos los derechos reservados.
// Sends "Nuevo mensaje de Nombre" through ntfy to the other members of a conversation.
// Called by the sender's app right after inserting a message (docs/09-decisiones.md, D18).
// Auth: the sender's JWT. The admin client reads the members' secret ntfy topics, which
// no client can read, and marks the message as notified so each message notifies once.
import { withSupabase } from 'npm:@supabase/server@1';

import {
  isFresh,
  notificationFor,
  pickRecipients,
  type Recipient,
} from '../_shared/notify-rules.ts';

const NTFY_TIMEOUT_MS = 8000;
const NTFY_BASE_URL = (Deno.env.get('NTFY_BASE_URL') ?? 'https://ntfy.sh').replace(/\/+$/, '');

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
    const userId = ctx.userClaims?.id;
    if (!userId) return Response.json({ error: 'not_authenticated' }, { status: 401 });

    let messageId: unknown;
    try {
      ({ message_id: messageId } = await req.json());
    } catch {
      return Response.json({ error: 'invalid_body' }, { status: 400 });
    }
    if (typeof messageId !== 'string') {
      return Response.json({ error: 'invalid_body' }, { status: 400 });
    }

    const db = ctx.supabaseAdmin;
    // Claim the message atomically: only its sender, only once, only while fresh.
    const { data: message, error: claimError } = await db
      .from('messages')
      .update({ notified_at: new Date().toISOString() })
      .eq('id', messageId)
      .eq('sender_id', userId)
      .is('notified_at', null)
      .select('id, conversation_id, kind, created_at')
      .maybeSingle();
    if (claimError) return Response.json({ error: 'lookup_failed' }, { status: 500 });
    if (!message) return Response.json({ sent: 0, reason: 'not_found_or_done' });
    const now = new Date();
    if (!isFresh(message.created_at, now)) return Response.json({ sent: 0, reason: 'too_old' });

    const [{ data: sender }, { data: conversation }, { data: members }] = await Promise.all([
      db.from('profiles').select('display_name').eq('id', userId).single(),
      db
        .from('conversations')
        .select('kind, title, request_state, request_by, circles(name)')
        .eq('id', message.conversation_id)
        .single(),
      db
        .from('conversation_members')
        .select('user_id, muted, last_read_at')
        .eq('conversation_id', message.conversation_id),
    ]);
    if (!members) return Response.json({ error: 'lookup_failed' }, { status: 500 });

    // A message request notifies once, on its first message; the rest wait in the inbox.
    const request = conversation?.request_state === 'pending' && conversation.request_by === userId;
    if (request) {
      const { count } = await db
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('conversation_id', message.conversation_id)
        .eq('sender_id', userId);
      if ((count ?? 0) > 1) return Response.json({ sent: 0, reason: 'request_followup' });
    }

    const ids = members.map((m) => m.user_id);
    const { data: topics } = await db
      .from('notification_settings')
      .select('user_id, ntfy_topic')
      .in('user_id', ids);
    const topicOf = new Map((topics ?? []).map((t) => [t.user_id, t.ntfy_topic]));
    const recipients = pickRecipients(
      members.map((m): Recipient => ({ ...m, ntfy_topic: topicOf.get(m.user_id) ?? null })),
      userId,
      now,
    );

    // deno-lint-ignore no-explicit-any
    const circleName = (conversation as any)?.circles?.name ?? null;
    const title = conversation?.kind === 'circle' ? circleName : (conversation?.title ?? null);
    const n = notificationFor({
      kind: message.kind,
      senderName: sender?.display_name ?? '',
      conversationId: message.conversation_id,
      conversationTitle: title,
      request,
    });

    const results = await Promise.allSettled(
      recipients.map((r) =>
        fetch(NTFY_BASE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic: r.ntfy_topic, ...n }),
          // A slow ntfy must not hold the function (and the sender's request) open.
          signal: AbortSignal.timeout(NTFY_TIMEOUT_MS),
        }).then((res) => {
          if (!res.ok) throw new Error(`ntfy ${res.status}`);
        }),
      ),
    );
    const sent = results.filter((r) => r.status === 'fulfilled').length;
    // Status codes only in logs; never topics or message content.
    const failed = results.length - sent;
    if (failed > 0) console.warn(`notify-message: ${failed} ntfy publish(es) failed`);
    return Response.json({ sent, failed });
  }),
};
