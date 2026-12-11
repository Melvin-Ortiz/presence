// Copyright © 2026 Quisoft One. Todos los derechos reservados.
// Push for friend requests, accepted requests, circle invitations and moderation notices,
// by direct push on Android or through ntfy.
// Called by the actor's app right after the RPC succeeds (same model as notify-message).
// Auth: the actor's JWT. The admin client claims the row atomically, so each event notifies
// once, only its actor can trigger it, and only while it is recent.
import { withSupabase } from 'npm:@supabase/server@1';

import { sendPush } from '../_shared/push.ts';
import { isRecent, isSocialEvent, socialNotificationFor } from '../_shared/social-rules.ts';

const NTFY_TIMEOUT_MS = 8000;
const NTFY_BASE_URL = (Deno.env.get('NTFY_BASE_URL') ?? 'https://ntfy.sh').replace(/\/+$/, '');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });
    const userId = ctx.userClaims?.id;
    if (!userId) return Response.json({ error: 'not_authenticated' }, { status: 401 });

    let event: unknown;
    let id: unknown;
    try {
      ({ event, id } = await req.json());
    } catch {
      return Response.json({ error: 'invalid_body' }, { status: 400 });
    }
    if (!isSocialEvent(event) || typeof id !== 'string' || !UUID.test(id)) {
      return Response.json({ error: 'invalid_body' }, { status: 400 });
    }

    const db = ctx.supabaseAdmin;
    const now = new Date();
    let recipient: string | null = null;
    let at: string | null = null;
    let circleName: string | null = null;

    if (event === 'friend_request') {
      const { data } = await db
        .from('friendships')
        .update({ request_notified_at: now.toISOString() })
        .eq('id', id)
        .eq('requester_id', userId)
        .eq('status', 'pending')
        .is('request_notified_at', null)
        .select('addressee_id, created_at')
        .maybeSingle();
      recipient = data?.addressee_id ?? null;
      at = data?.created_at ?? null;
    } else if (event === 'friend_accepted') {
      const { data } = await db
        .from('friendships')
        .update({ accept_notified_at: now.toISOString() })
        .eq('id', id)
        .eq('addressee_id', userId)
        .eq('status', 'accepted')
        .is('accept_notified_at', null)
        .select('requester_id, responded_at')
        .maybeSingle();
      recipient = data?.requester_id ?? null;
      at = data?.responded_at ?? null;
    } else if (event === 'moderation') {
      // Only the moderator who acted can trigger the notice to the person affected.
      const { data } = await db
        .from('moderation_actions')
        .update({ notified_at: now.toISOString() })
        .eq('id', id)
        .eq('moderator_id', userId)
        .is('notified_at', null)
        .select('target_user_id, created_at')
        .maybeSingle();
      recipient = data?.target_user_id ?? null;
      at = data?.created_at ?? null;
    } else {
      const { data } = await db
        .from('circle_requests')
        .update({ notified_at: now.toISOString() })
        .eq('id', id)
        .eq('invited_by', userId)
        .is('notified_at', null)
        .select('user_id, created_at, circles(name)')
        .maybeSingle();
      recipient = data?.user_id ?? null;
      at = data?.created_at ?? null;
      // deno-lint-ignore no-explicit-any
      circleName = (data as any)?.circles?.name ?? null;
    }

    if (!recipient) return Response.json({ sent: 0, reason: 'not_found_or_done' });
    if (!isRecent(at, now)) return Response.json({ sent: 0, reason: 'too_old' });

    const [{ data: actor }, { data: topic }, { data: pushRows }] = await Promise.all([
      db.from('profiles').select('display_name').eq('id', userId).single(),
      db.from('notification_settings').select('ntfy_topic').eq('user_id', recipient).maybeSingle(),
      db.from('push_tokens').select('token').eq('user_id', recipient),
    ]);
    const tokens = (pushRows ?? []).map((r) => r.token as string);
    if (!topic?.ntfy_topic && tokens.length === 0) {
      return Response.json({ sent: 0, reason: 'no_topic' });
    }

    const n = socialNotificationFor({ event, actorName: actor?.display_name ?? '', circleName });
    // Direct push first; ntfy when there is no device registered or Expo could not deliver.
    if (tokens.length > 0) {
      try {
        if (await sendPush(db, tokens, n)) return Response.json({ sent: 1 });
      } catch {
        // Fall through to ntfy.
      }
    }
    if (!topic?.ntfy_topic) return Response.json({ sent: 0, failed: 1 });
    try {
      const res = await fetch(NTFY_BASE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topic.ntfy_topic, ...n }),
        signal: AbortSignal.timeout(NTFY_TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`ntfy ${res.status}`);
    } catch {
      // Status only in logs; never topics or names.
      console.warn('notify-social: notification failed');
      return Response.json({ sent: 0, failed: 1 });
    }
    return Response.json({ sent: 1 });
  }),
};
